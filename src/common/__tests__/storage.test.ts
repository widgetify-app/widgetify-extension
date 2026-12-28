import { describe, expect, it } from 'bun:test'

const { mock, afterAll } = (await import('bun:test')) as Record<string, any>
const realWxtStorage = await import('wxt/utils/storage')

const memoryStore = new Map<string, unknown>()
const stripPrefix = (key: string) => key.replace(/^local:/, '')

mock.module('wxt/utils/storage', () => ({
	...realWxtStorage,
	storage: {
		...realWxtStorage.storage,
		getItem: async (key: string) => {
			const normalized = stripPrefix(key)
			return memoryStore.has(normalized) ? memoryStore.get(normalized) : null
		},
		setItem: async (key: string, value: unknown) => {
			memoryStore.set(stripPrefix(key), value)
		},
		removeItem: async (key: string) => {
			memoryStore.delete(stripPrefix(key))
		},
		getItems: async (keys: string[]) =>
			keys.map((key) => {
				const normalized = stripPrefix(key)
				return {
					key,
					value: memoryStore.has(normalized)
						? memoryStore.get(normalized)
						: null,
				}
			}),
		clear: async () => {
			memoryStore.clear()
		},
		snapshot: async () => Object.fromEntries(memoryStore.entries()),
		watch: () => () => {},
	},
}))

const {
	getFromStorage,
	getMultipleFromStorage,
	getWithExpiry,
	sanitizeFirefoxStorageValue,
} = await import('../storage')

afterAll(() => {
	mock.module('wxt/utils/storage', () => realWxtStorage)
})

describe('sanitizeFirefoxStorageValue', () => {
	it('preserves native boolean values', () => {
		expect(sanitizeFirefoxStorageValue('testKey', true)).toBe(true)
		expect(sanitizeFirefoxStorageValue('testKey', false)).toBe(false)
	})

	it('preserves native number values', () => {
		expect(sanitizeFirefoxStorageValue('testKey', 42)).toBe(42)
		expect(sanitizeFirefoxStorageValue('testKey', 0)).toBe(0)
	})

	it('preserves null and undefined values', () => {
		expect(sanitizeFirefoxStorageValue('testKey', null)).toBeNull()
		expect(sanitizeFirefoxStorageValue('testKey', undefined)).toBeUndefined()
	})

	it('parses JSON stringified objects from legacy Firefox storage', () => {
		const raw = JSON.stringify({ fontFamily: 'Vazir', ui: 'CUSTOM' })
		expect(sanitizeFirefoxStorageValue('appearance', raw)).toEqual({
			fontFamily: 'Vazir',
			ui: 'CUSTOM',
		})
	})

	it('parses JSON stringified arrays from legacy Firefox storage', () => {
		const raw = JSON.stringify(['item-1', 'item-2'])
		expect(sanitizeFirefoxStorageValue('testKey', raw)).toEqual(['item-1', 'item-2'])
	})

	it('unwraps double-serialized JSON strings', () => {
		const doubleSerialized = JSON.stringify(JSON.stringify({ key: 'val' }))
		expect(sanitizeFirefoxStorageValue('testKey', doubleSerialized)).toEqual({
			key: 'val',
		})
	})

	it('leaves normal non-JSON strings intact', () => {
		expect(sanitizeFirefoxStorageValue('testKey', 'plain-text-string')).toBe(
			'plain-text-string'
		)
	})

	it('purges corrupted string-spread numeric keys that cause memory leaks in Firefox', () => {
		const corrupted: Record<string, any> = {
			fontFamily: 'CustomFont',
			contentAlignment: 'center',
			ui: 'CUSTOM',
		}
		// Add hundreds of stringified numeric keys from legacy spread
		for (let i = 0; i < 500; i++) {
			corrupted[String(i)] = 'x'
		}

		const sanitized = sanitizeFirefoxStorageValue<Record<string, any>>(
			'appearance',
			corrupted
		)
		expect(sanitized).toEqual({
			fontFamily: 'CustomFont',
			contentAlignment: 'center',
			ui: 'CUSTOM',
		})
		expect(Object.keys(sanitized)).toEqual(['fontFamily', 'contentAlignment', 'ui'])
	})
})

describe('getFromStorage', () => {
	it('preserves falsy primitive values and matches getMultipleFromStorage', async () => {
		memoryStore.clear()
		memoryStore.set('accountSyncAt', 0)
		memoryStore.set('lastVersion', '')
		memoryStore.set('navbarVisible', false)

		expect(await getFromStorage('accountSyncAt')).toBe(0)
		expect(await getFromStorage('lastVersion')).toBe('')
		expect(await getFromStorage('navbarVisible')).toBe(false)
		expect(await getFromStorage('theme')).toBeNull()

		expect(
			await getMultipleFromStorage([
				'accountSyncAt',
				'lastVersion',
				'navbarVisible',
				'theme',
			])
		).toEqual({
			accountSyncAt: 0,
			lastVersion: '',
			navbarVisible: false,
			theme: null,
		})
	})

	it('returns null when stored value is null or undefined', async () => {
		memoryStore.clear()
		memoryStore.set('theme', null)
		memoryStore.set('lastVersion', undefined)

		expect(await getFromStorage('theme')).toBeNull()
		expect(await getFromStorage('lastVersion')).toBeNull()
	})
})

describe('getWithExpiry', () => {
	it('returns unexpired values including falsy primitives', async () => {
		memoryStore.clear()
		const future = Date.now() + 60_000
		memoryStore.set('pushPreference', { value: false, expiry: future })
		memoryStore.set('accountSyncAt', { value: 0, expiry: future })
		memoryStore.set('lastVersion', { value: '', expiry: future })

		expect(await getWithExpiry('pushPreference')).toBe(false)
		expect(await getWithExpiry('accountSyncAt')).toBe(0)
		expect(await getWithExpiry('lastVersion')).toBe('')
	})

	it('removes expired entries and returns null', async () => {
		memoryStore.clear()
		memoryStore.set('pushPreference', {
			value: true,
			expiry: Date.now() - 1000,
		})

		expect(await getWithExpiry('pushPreference')).toBeNull()
		expect(memoryStore.has('pushPreference')).toBe(false)
	})

	it('returns null for malformed non-object or invalid-expiry entries', async () => {
		memoryStore.clear()
		const malformed: unknown[] = [
			'plain-string',
			42,
			0,
			'',
			false,
			['not-an-expiry-object'],
			{ value: true },
			{ value: true, expiry: 'later' },
			{ value: true, expiry: Number.NaN },
		]

		for (const entry of malformed) {
			memoryStore.set('pushPreference', entry)
			expect(await getWithExpiry('pushPreference')).toBeNull()
		}
	})
})
