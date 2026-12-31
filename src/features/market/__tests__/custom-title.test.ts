import { describe, expect, it } from 'bun:test'
import { buildCustomTitlePurchasePayload } from '@/services/market/custom-browser-title'
import { MarketItemType } from '@/services/market/market.interface'
import {
	capCustomTitleInput,
	countCustomTitleChars,
	findCustomBrowserTitles,
	isCustomBrowserTitleItem,
	normalizeCustomTitle,
} from '../utils/custom-title'
import {
	CUSTOM_TAB_TITLE_UNDO_MS,
	createPendingDeleteController,
	isNotFoundDeleteError,
	replayPendingDeletes,
} from '../utils/custom-title-delete'

describe('normalizeCustomTitle', () => {
	it('trims and collapses spaces and newlines into one space', () => {
		expect(normalizeCustomTitle('  hello   world  ', 60)).toBe('hello world')
		expect(normalizeCustomTitle('line one\nline two', 60)).toBe('line one line two')
		expect(normalizeCustomTitle('a\t\tb', 60)).toBe('a b')
	})

	it('drops control characters', () => {
		expect(normalizeCustomTitle('a\u0000b\u001fc', 60)).toBe('a b c')
	})

	it('cuts to the max length and trims the cut edge', () => {
		expect(normalizeCustomTitle('abcdef', 3)).toBe('abc')
		expect(normalizeCustomTitle('ab cdef', 3)).toBe('ab')
	})

	it('returns an empty string for blank input', () => {
		expect(normalizeCustomTitle('   \n\t ', 60)).toBe('')
		expect(normalizeCustomTitle('', 60)).toBe('')
	})

	it('slices by Unicode code points without splitting emojis', () => {
		const input = `${'a'.repeat(59)}🚀🔥`
		const result = normalizeCustomTitle(input, 60)
		expect(result).toBe(`${'a'.repeat(59)}🚀`)
		expect(countCustomTitleChars(result)).toBe(60)
		// Ensure no lone UTF-16 surrogates remain
		expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(result)).toBe(false)
		expect(/(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(result)).toBe(false)
	})

	it('caps raw input safely by Unicode code points', () => {
		expect(capCustomTitleInput('🚀🔥✨🌟', 2)).toBe('🚀🔥')
		expect(countCustomTitleChars('🚀🔥')).toBe(2)
	})
})

describe('custom browser title ownership and purchase payload', () => {
	const title = (id: string, extra: Record<string, unknown> = {}) => ({
		id,
		type: MarketItemType.BROWSER_TITLE,
		value: id,
		...extra,
	})

	it('marks only items with meta.custom true as custom titles', () => {
		expect(isCustomBrowserTitleItem(title('a', { meta: { custom: true } }))).toBe(
			true
		)
		expect(isCustomBrowserTitleItem(title('b', { meta: { custom: false } }))).toBe(
			false
		)
		expect(isCustomBrowserTitleItem(title('c'))).toBe(false)
	})

	it('returns all owned custom titles from inventory', () => {
		const first = title('mine-1', { meta: { custom: true } })
		const second = title('mine-2', { meta: { custom: true } })
		expect(
			findCustomBrowserTitles({
				fonts: [],
				themes: [],
				pagination: { totalPages: 1, total: 3 },
				browser_titles: [title('ready'), first, second],
			})
		).toEqual([first, second])
	})

	it('returns empty array when inventory is missing or has no custom title', () => {
		expect(findCustomBrowserTitles(undefined)).toEqual([])
		expect(
			findCustomBrowserTitles({
				fonts: [],
				themes: [],
				pagination: { totalPages: 0, total: 0 },
				browser_titles: [],
			})
		).toEqual([])
	})

	it('builds a purchase payload with only title and no browserTitleId edit field', () => {
		const payload = buildCustomTitlePurchasePayload('My Title')
		expect(payload).toEqual({ title: 'My Title' })
		expect('browserTitleId' in payload).toBe(false)
	})
})

describe('custom title pending delete controller (5s undo)', () => {
	function createFakeTimers() {
		let nextId = 1
		const tasks = new Map<number, { fn: () => void; ms: number }>()
		return {
			tasks,
			setTimer: (fn: () => void, ms: number) => {
				const id = nextId++
				tasks.set(id, { fn, ms })
				return id as unknown as ReturnType<typeof setTimeout>
			},
			clearTimer: (handle: ReturnType<typeof setTimeout>) => {
				tasks.delete(handle as unknown as number)
			},
			fireAll: () => {
				const current = [...tasks.entries()]
				tasks.clear()
				for (const [, task] of current) {
					task.fn()
				}
			},
			fire: (id: number) => {
				const task = tasks.get(id)
				if (!task) return
				tasks.delete(id)
				task.fn()
			},
		}
	}

	it('uses a 5000ms undo window', () => {
		expect(CUSTOM_TAB_TITLE_UNDO_MS).toBe(5000)
	})

	it('removes optimistically and restores without committing when undone within 5s', () => {
		const timers = createFakeTimers()
		let items = [{ id: 'c1', value: 'First' }]
		const committed: string[] = []
		let undoneCount = 0

		const controller = createPendingDeleteController<{ id: string; value: string }>({
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
			getId: (item) => item.id,
			onOptimisticRemove: ({ id }) => {
				items = items.filter((item) => item.id !== id)
			},
			onRestore: ({ item }) => {
				items = [...items, item]
			},
			onCommit: ({ id }) => {
				committed.push(id)
			},
			onUndo: () => {
				undoneCount += 1
			},
		})

		expect(controller.schedule({ id: 'c1', value: 'First' }, undefined)).toBe(true)
		expect(items).toEqual([])
		expect([...timers.tasks.values()][0].ms).toBe(5000)

		expect(controller.undo('c1')).toBe(true)
		expect(items).toEqual([{ id: 'c1', value: 'First' }])
		expect(undoneCount).toBe(1)
		expect(timers.tasks.size).toBe(0)

		timers.fireAll()
		expect(committed).toEqual([])
	})

	it('commits once after 5s expiry and ignores later undo calls', async () => {
		const timers = createFakeTimers()
		let items = [{ id: 'c1', value: 'First' }]
		const committed: string[] = []

		const controller = createPendingDeleteController<{ id: string; value: string }>({
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
			getId: (item) => item.id,
			onOptimisticRemove: ({ id }) => {
				items = items.filter((item) => item.id !== id)
			},
			onRestore: ({ item }) => {
				items = [...items, item]
			},
			onCommit: ({ id }) => {
				committed.push(id)
			},
		})

		controller.schedule({ id: 'c1', value: 'First' }, undefined)
		timers.fireAll()
		await Promise.resolve()

		expect(committed).toEqual(['c1'])
		expect(items).toEqual([])
		expect(controller.undo('c1')).toBe(false)
		expect(items).toEqual([])
	})

	it('rolls back and reports error when final delete fails', async () => {
		const timers = createFakeTimers()
		let items = [{ id: 'c1', value: 'First' }]
		let reportedError: unknown

		const controller = createPendingDeleteController<{ id: string; value: string }>({
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
			getId: (item) => item.id,
			onOptimisticRemove: ({ id }) => {
				items = items.filter((item) => item.id !== id)
			},
			onRestore: ({ item }) => {
				items = [...items, item]
			},
			onCommit: async () => {
				throw new Error('network error')
			},
			onCommitError: (_entry, error) => {
				reportedError = error
			},
		})

		controller.schedule({ id: 'c1', value: 'First' }, undefined)
		timers.fireAll()
		await Promise.resolve()
		await Promise.resolve()

		expect(items).toEqual([{ id: 'c1', value: 'First' }])
		expect(reportedError).toBeInstanceOf(Error)
	})

	it('tracks multiple independent pending deletes and rejects duplicate schedule', async () => {
		const timers = createFakeTimers()
		let items = [
			{ id: 'c1', value: 'One' },
			{ id: 'c2', value: 'Two' },
		]
		const committed: string[] = []

		const controller = createPendingDeleteController<{ id: string; value: string }>({
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
			getId: (item) => item.id,
			onOptimisticRemove: ({ id }) => {
				items = items.filter((item) => item.id !== id)
			},
			onRestore: ({ item }) => {
				items = [...items, item]
			},
			onCommit: ({ id }) => {
				committed.push(id)
			},
		})

		expect(controller.schedule({ id: 'c1', value: 'One' }, undefined)).toBe(true)
		expect(controller.schedule({ id: 'c1', value: 'One' }, undefined)).toBe(false)
		expect(controller.schedule({ id: 'c2', value: 'Two' }, undefined)).toBe(true)
		expect(controller.pendingIds()).toEqual(['c1', 'c2'])

		expect(controller.undo('c1')).toBe(true)
		expect(items).toEqual([{ id: 'c1', value: 'One' }])

		timers.fireAll()
		await Promise.resolve()
		expect(committed).toEqual(['c2'])
		expect(items).toEqual([{ id: 'c1', value: 'One' }])
	})

	it('flushes pending deletes immediately with keepalive on tab close without double-sending', async () => {
		const timers = createFakeTimers()
		const stored = new Set<string>()
		const calls: Array<{ id: string; keepalive: boolean; reason: string }> = []
		let restoredCount = 0

		const controller = createPendingDeleteController<{ id: string; value: string }>({
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
			getId: (item) => item.id,
			persistAdd: (id) => {
				stored.add(id)
			},
			persistRemove: (id) => {
				stored.delete(id)
			},
			onOptimisticRemove: () => {},
			onRestore: () => {
				restoredCount += 1
			},
			onCommit: ({ id }, meta) => {
				calls.push({ id, keepalive: meta.keepalive, reason: meta.reason })
			},
		})

		controller.schedule({ id: 'c1', value: 'Closing' }, undefined)
		expect(stored.has('c1')).toBe(true)
		expect(timers.tasks.size).toBe(1)

		// Simulate beforeunload followed immediately by pagehide
		const firstFlush = controller.flushPending()
		const secondFlush = controller.flushPending()
		await Promise.resolve()

		expect(firstFlush).toEqual(['c1'])
		expect(secondFlush).toEqual([])
		expect(timers.tasks.size).toBe(0)
		expect(calls).toEqual([{ id: 'c1', keepalive: true, reason: 'flush' }])
		expect(stored.has('c1')).toBe(false)
		expect(restoredCount).toBe(0)

		// Timer firing after flush should do nothing
		timers.fireAll()
		expect(calls).toHaveLength(1)
	})

	it('keeps pending ID in storage without restoring when unload flush fails', async () => {
		const timers = createFakeTimers()
		const stored = new Set<string>()
		let restoredCount = 0
		let errorCount = 0

		const controller = createPendingDeleteController<{ id: string; value: string }>({
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
			getId: (item) => item.id,
			persistAdd: (id) => {
				stored.add(id)
			},
			persistRemove: (id) => {
				stored.delete(id)
			},
			onOptimisticRemove: () => {},
			onRestore: () => {
				restoredCount += 1
			},
			onCommit: async () => {
				throw new Error('tab closing network abort')
			},
			onCommitError: () => {
				errorCount += 1
			},
		})

		controller.schedule({ id: 'c1', value: 'Crash' }, undefined)
		controller.flushPending()
		await Promise.resolve()
		await Promise.resolve()

		expect(stored.has('c1')).toBe(true)
		expect(restoredCount).toBe(0)
		expect(errorCount).toBe(0)
	})

	it('sends no DELETE on flush when undo was clicked before closing the tab', async () => {
		const timers = createFakeTimers()
		const stored = new Set<string>()
		const committed: string[] = []

		const controller = createPendingDeleteController<{ id: string; value: string }>({
			setTimer: timers.setTimer,
			clearTimer: timers.clearTimer,
			getId: (item) => item.id,
			persistAdd: (id) => {
				stored.add(id)
			},
			persistRemove: (id) => {
				stored.delete(id)
			},
			onOptimisticRemove: () => {},
			onRestore: () => {},
			onCommit: ({ id }) => {
				committed.push(id)
			},
		})

		controller.schedule({ id: 'c1', value: 'Keep me' }, undefined)
		expect(stored.has('c1')).toBe(true)

		expect(controller.undo('c1')).toBe(true)
		expect(stored.has('c1')).toBe(false)

		expect(controller.flushPending()).toEqual([])
		await Promise.resolve()
		expect(committed).toEqual([])
	})

	it('replays leftover pending deletes on reopen, skips active undo items, and treats 404 as deleted', async () => {
		const stored = new Set<string>([
			'leftover-ok',
			'leftover-404',
			'leftover-fail',
			'active-undo',
		])
		const committed: string[] = []
		const succeeded: string[] = []

		const result = await replayPendingDeletes({
			loadIds: async () => [...stored],
			removeId: async (id) => {
				stored.delete(id)
			},
			shouldSkip: (id) => id === 'active-undo',
			isAlreadyDeleted: isNotFoundDeleteError,
			commit: async (id) => {
				committed.push(id)
				if (id === 'leftover-404') {
					throw { response: { status: 404 } }
				}
				if (id === 'leftover-fail') {
					throw new Error('offline')
				}
			},
			onSuccess: (id) => {
				succeeded.push(id)
			},
		})

		expect(committed).toEqual(['leftover-ok', 'leftover-404', 'leftover-fail'])
		expect(result.completed).toEqual(['leftover-ok', 'leftover-404'])
		expect(result.failed).toEqual(['leftover-fail'])
		expect(succeeded).toEqual(['leftover-ok', 'leftover-404'])
		expect([...stored]).toEqual(['leftover-fail', 'active-undo'])
	})
})
