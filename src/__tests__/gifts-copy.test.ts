import { describe, expect, it } from 'bun:test'
import { createGiftsCopyStore, type GiftsCopyEntry } from '@/services/gifts/gifts-copy'
import { markFeaturedSeen } from '@/services/gifts/gifts-map'

function deferred<T>() {
	let resolve!: (value: T) => void
	const promise = new Promise<T>((done) => {
		resolve = done
	})
	return { promise, resolve }
}

function fakeStorage(initial: GiftsCopyEntry | null = null) {
	let current = initial
	let setCalls = 0
	return {
		get: async () => current,
		set: async (entry: GiftsCopyEntry) => {
			setCalls += 1
			current = entry
		},
		remove: async () => {
			current = null
		},
		snapshot: () => current,
		setCalls: () => setCalls,
	}
}

describe('gifts copy store', () => {
	it('does not resurrect a cleared cache when markSeen finishes after clear', async () => {
		const storage = fakeStorage({
			value: { items: [], featured: [{ programId: 'a', seenBefore: false }] },
			at: 100,
		})
		const gate = deferred<GiftsCopyEntry | null>()
		const store = createGiftsCopyStore({
			get: () => gate.promise,
			set: storage.set,
			remove: storage.remove,
			markSeen: markFeaturedSeen,
		})

		const seenTask = store.markSeen('a')
		const clearTask = store.clear()
		gate.resolve({
			value: { items: [], featured: [{ programId: 'a', seenBefore: false }] },
			at: 100,
		})

		await Promise.all([seenTask, clearTask])

		expect(storage.snapshot()).toBeNull()
		expect(storage.setCalls()).toBe(0)
	})

	it('does not overwrite a fresher server write with a stale markSeen', async () => {
		const fresh: GiftsCopyEntry = {
			value: { items: [], featured: [{ programId: 'b', seenBefore: false }] },
			at: 200,
		}
		const storage = fakeStorage({
			value: { items: [], featured: [{ programId: 'a', seenBefore: false }] },
			at: 100,
		})
		const store = createGiftsCopyStore({
			get: storage.get,
			set: storage.set,
			remove: storage.remove,
			markSeen: markFeaturedSeen,
		})

		const seenTask = store.markSeen('a')
		const writeTask = store.write(fresh)
		await Promise.all([seenTask, writeTask])

		expect(storage.snapshot()).toEqual(fresh)
		expect(storage.setCalls()).toBe(1)
	})

	it('serializes back-to-back markSeen calls without losing either update', async () => {
		const storage = fakeStorage({
			value: {
				items: [],
				featured: [
					{ programId: 'a', seenBefore: false },
					{ programId: 'b', seenBefore: false },
				],
			},
			at: 100,
		})
		const store = createGiftsCopyStore({
			get: storage.get,
			set: storage.set,
			remove: storage.remove,
			markSeen: markFeaturedSeen,
		})

		await Promise.all([store.markSeen('a'), store.markSeen('b')])

		const saved = storage.snapshot()
		if (!saved) {
			throw new Error('expected cached gifts entry')
		}
		const featured = (
			saved.value as {
				featured: Array<{ programId: string; seenBefore: boolean }>
			}
		).featured
		expect(featured.map((entry) => entry.seenBefore)).toEqual([true, true])
	})

	it('leaves storage empty when markSeen runs with no cached entry', async () => {
		const storage = fakeStorage(null)
		const store = createGiftsCopyStore({
			get: storage.get,
			set: storage.set,
			remove: storage.remove,
			markSeen: markFeaturedSeen,
		})

		await store.markSeen('a')

		expect(storage.snapshot()).toBeNull()
		expect(storage.setCalls()).toBe(0)
	})
})
