import { describe, expect, it } from 'bun:test'
import { createRefreshCoordinator } from '@/services/auth/refresh-policy'

function createHarness(overrides?: {
	refreshToken?: string | null
	getRefreshTokenError?: Error
	requestRefresh?: (token: string) => Promise<unknown>
	saveAccessTokenError?: Error
}) {
	const saved: string[] = []
	let refreshCalls = 0
	let unauthorizedCalls = 0

	const coordinator = createRefreshCoordinator({
		getRefreshToken: async () => {
			if (overrides?.getRefreshTokenError) throw overrides.getRefreshTokenError
			return overrides && 'refreshToken' in overrides
				? (overrides.refreshToken ?? null)
				: 'rt-1'
		},
		requestRefresh: async (token) => {
			refreshCalls += 1
			if (overrides?.requestRefresh) return overrides.requestRefresh(token)
			return { data: 'access-new' }
		},
		saveAccessToken: async (token) => {
			if (overrides?.saveAccessTokenError) throw overrides.saveAccessTokenError
			saved.push(token)
		},
		onUnauthorized: () => {
			unauthorizedCalls += 1
		},
	})

	return {
		coordinator,
		saved,
		getRefreshCalls: () => refreshCalls,
		getUnauthorizedCalls: () => unauthorizedCalls,
	}
}

describe('createRefreshCoordinator', () => {
	it('saves and returns the new access token on success', async () => {
		const h = createHarness()

		const outcome = await h.coordinator.refresh()

		expect(outcome).toEqual({ status: 'refreshed', token: 'access-new' })
		expect(h.saved).toEqual(['access-new'])
		expect(h.getRefreshCalls()).toBe(1)
		expect(h.getUnauthorizedCalls()).toBe(0)
	})

	it('returns unauthorized once without calling refresh when refresh token is missing', async () => {
		const h = createHarness({ refreshToken: null })

		const outcome = await h.coordinator.refresh()

		expect(outcome).toEqual({ status: 'unauthorized' })
		expect(h.getRefreshCalls()).toBe(0)
		expect(h.getUnauthorizedCalls()).toBe(1)
	})

	it('returns unauthorized once on 401 from refresh', async () => {
		const h = createHarness({
			requestRefresh: async () => {
				throw { response: { status: 401 } }
			},
		})

		const outcome = await h.coordinator.refresh()

		expect(outcome).toEqual({ status: 'unauthorized' })
		expect(h.getUnauthorizedCalls()).toBe(1)
		expect(h.saved).toEqual([])
	})

	it('returns unauthorized once on 403 from refresh', async () => {
		const h = createHarness({
			requestRefresh: async () => {
				throw { response: { status: 403 } }
			},
		})

		const outcome = await h.coordinator.refresh()

		expect(outcome).toEqual({ status: 'unauthorized' })
		expect(h.getUnauthorizedCalls()).toBe(1)
		expect(h.saved).toEqual([])
	})

	it('returns unauthorized for malformed 2xx payloads', async () => {
		for (const payload of [
			undefined,
			null,
			{},
			{ data: null },
			{ data: '' },
			{ data: 123 },
		]) {
			const h = createHarness({ requestRefresh: async () => payload })

			const outcome = await h.coordinator.refresh()

			expect(outcome).toEqual({ status: 'unauthorized' })
			expect(h.getUnauthorizedCalls()).toBe(1)
			expect(h.saved).toEqual([])
		}
	})

	it('returns transient with the thrown error on network, timeout, 5xx, and 429 failures', async () => {
		const errors = [
			{ code: 'ERR_NETWORK' },
			{ code: 'ECONNABORTED' },
			{ response: { status: 500 } },
			{ response: { status: 502 } },
			{ response: { status: 503 } },
			{ response: { status: 429 } },
		]

		for (const err of errors) {
			const h = createHarness({
				requestRefresh: async () => {
					throw err
				},
			})

			const outcome = await h.coordinator.refresh()

			expect(outcome).toEqual({ status: 'transient', error: err })
			expect(h.getUnauthorizedCalls()).toBe(0)
			expect(h.saved).toEqual([])
		}
	})

	it('deduplicates concurrent refreshes and triggers onUnauthorized only once', async () => {
		let release!: () => void
		const gate = new Promise<void>((resolve) => {
			release = resolve
		})

		const h = createHarness({
			requestRefresh: async () => {
				await gate
				throw { response: { status: 401 } }
			},
		})

		const pending = Promise.all([
			h.coordinator.refresh(),
			h.coordinator.refresh(),
			h.coordinator.refresh(),
			h.coordinator.refresh(),
			h.coordinator.refresh(),
		])
		release()
		const outcomes = await pending

		expect(h.getRefreshCalls()).toBe(1)
		expect(h.getUnauthorizedCalls()).toBe(1)
		expect(outcomes).toEqual(Array(5).fill({ status: 'unauthorized' }))
	})

	it('clears in-flight state after unauthorized and transient outcomes', async () => {
		let attempt = 0
		const h = createHarness({
			requestRefresh: async () => {
				attempt += 1
				if (attempt === 1) throw { response: { status: 503 } }
				if (attempt === 2) throw { response: { status: 401 } }
				return { data: 'access-after-retry' }
			},
		})

		expect((await h.coordinator.refresh()).status).toBe('transient')
		expect((await h.coordinator.refresh()).status).toBe('unauthorized')
		expect(await h.coordinator.refresh()).toEqual({
			status: 'refreshed',
			token: 'access-after-retry',
		})
		expect(h.getRefreshCalls()).toBe(3)
		expect(h.getUnauthorizedCalls()).toBe(1)
	})

	it('returns transient without logout if reading or saving tokens throws', async () => {
		const readErr = new Error('storage read failed')
		const readHarness = createHarness({ getRefreshTokenError: readErr })
		expect(await readHarness.coordinator.refresh()).toEqual({
			status: 'transient',
			error: readErr,
		})
		expect(readHarness.getUnauthorizedCalls()).toBe(0)

		const writeErr = new Error('storage write failed')
		const writeHarness = createHarness({ saveAccessTokenError: writeErr })
		expect(await writeHarness.coordinator.refresh()).toEqual({
			status: 'transient',
			error: writeErr,
		})
		expect(writeHarness.getUnauthorizedCalls()).toBe(0)
	})
})
