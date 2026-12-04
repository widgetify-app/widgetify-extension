import { describe, expect, it } from 'bun:test'
import type { GiftInboxItem, GiftStatus } from '@/services/gifts/gifts.interface'
import {
	GIFT_TABS,
	focusTab,
	groupGifts,
	nextTabIndex,
	rowsForTab,
	withSnapshots,
	tabOf,
} from '../utils/gift-tabs'

function gift(programId: string, status: GiftStatus, grantedAt?: string): GiftInboxItem {
	return {
		programId,
		kind: 'CAMPAIGN',
		repeat: 'ONCE',
		nextAt: null,
		status,
		userTitle: programId,
		userMessage: null,
		sourceLabel: null,
		instruction: null,
		coins: 10,
		proDays: 0,
		endsAt: '2026-12-10T00:00:00.000Z',
		grant: grantedAt
			? {
					id: programId,
					coins: 10,
					proDays: 0,
					vipEffect: 'NONE',
					vipAfter: null,
					grantedAt,
				}
			: null,
	}
}

describe('tabOf', () => {
	it('puts a gift that can be claimed on the first tab', () => {
		expect(tabOf('AVAILABLE')).toBe('available')
	})

	it('puts a claimed gift on the second tab', () => {
		expect(tabOf('CLAIMED')).toBe('claimed')
	})

	it('puts a gift that is full and a gift that ended together on the third tab', () => {
		expect(tabOf('UNAVAILABLE')).toBe('unavailable')
		expect(tabOf('EXPIRED')).toBe('unavailable')
	})

	it('has exactly three tabs in the order the modal shows them', () => {
		expect(GIFT_TABS).toEqual(['available', 'claimed', 'unavailable'])
	})
})

describe('groupGifts', () => {
	it('returns three empty groups for an empty inbox', () => {
		expect(groupGifts([])).toEqual({ available: [], claimed: [], unavailable: [] })
	})

	it('splits the inbox by tab and keeps the order the server chose', () => {
		const groups = groupGifts([
			gift('a1', 'AVAILABLE'),
			gift('u1', 'UNAVAILABLE'),
			gift('a2', 'AVAILABLE'),
			gift('e1', 'EXPIRED'),
		])

		expect(groups.available.map((entry) => entry.programId)).toEqual(['a1', 'a2'])
		expect(groups.unavailable.map((entry) => entry.programId)).toEqual(['u1', 'e1'])
	})

	it('lists the newest claim first, and a claim without a date last', () => {
		const groups = groupGifts([
			gift('old', 'CLAIMED', '2026-11-01T00:00:00.000Z'),
			gift('none', 'CLAIMED'),
			gift('new', 'CLAIMED', '2026-12-02T00:00:00.000Z'),
		])

		expect(groups.claimed.map((entry) => entry.programId)).toEqual([
			'new',
			'old',
			'none',
		])
	})

	it('does not change the array it was given', () => {
		const items = [
			gift('a', 'CLAIMED', '2026-11-01T00:00:00.000Z'),
			gift('b', 'CLAIMED', '2026-12-01T00:00:00.000Z'),
		]

		groupGifts(items)

		expect(items.map((entry) => entry.programId)).toEqual(['a', 'b'])
	})
})

describe('rowsForTab', () => {
	const items = [
		gift('a', 'AVAILABLE'),
		gift('b', 'AVAILABLE'),
		gift('c', 'AVAILABLE'),
		gift('d', 'CLAIMED', '2026-11-01T00:00:00.000Z'),
	]

	it('shows the live group when nothing is frozen yet', () => {
		expect(
			rowsForTab('available', items, null, new Set()).map(
				(entry) => entry.programId
			)
		).toEqual(['a', 'b', 'c'])
	})

	it('keeps a gift in its row after it was claimed while the modal stays open', () => {
		const after = [
			gift('a', 'AVAILABLE'),
			gift('b', 'CLAIMED', '2026-12-03T00:00:00.000Z'),
			gift('c', 'AVAILABLE'),
			gift('d', 'CLAIMED', '2026-11-01T00:00:00.000Z'),
		]
		const rows = rowsForTab('available', after, ['a', 'b', 'c'], new Set(['b']))

		expect(rows.map((entry) => entry.programId)).toEqual(['a', 'b', 'c'])
		expect(rows[1].status).toBe('CLAIMED')
	})

	it('drops a claimed gift that is not sticky when the list is built again', () => {
		const after = [
			gift('a', 'AVAILABLE'),
			gift('b', 'CLAIMED', '2026-12-03T00:00:00.000Z'),
			gift('c', 'AVAILABLE'),
		]

		expect(
			rowsForTab('available', after, ['a', 'b', 'c'], new Set()).map(
				(entry) => entry.programId
			)
		).toEqual(['a', 'c'])
	})

	it('keeps a refused gift in its row after the inbox moves it to another tab', () => {
		const after = [
			gift('a', 'AVAILABLE'),
			gift('c', 'AVAILABLE'),
			gift('b', 'UNAVAILABLE'),
		]
		const rows = rowsForTab('available', after, ['a', 'b', 'c'], new Set(['b']))

		expect(rows.map((entry) => entry.programId)).toEqual(['a', 'b', 'c'])
	})

	it('adds a gift that arrived after the freeze at the end', () => {
		const rows = rowsForTab(
			'available',
			[...items, gift('e', 'AVAILABLE')],
			['a', 'b', 'c'],
			new Set()
		)

		expect(rows.map((entry) => entry.programId)).toEqual(['a', 'b', 'c', 'e'])
	})

	it('forgets a frozen gift that is gone from the inbox', () => {
		const rows = rowsForTab(
			'available',
			[gift('a', 'AVAILABLE')],
			['a', 'b'],
			new Set(['b'])
		)

		expect(rows.map((entry) => entry.programId)).toEqual(['a'])
	})

	it('shows the claimed tab with the newest claim first', () => {
		const rows = rowsForTab('claimed', items, null, new Set())

		expect(rows.map((entry) => entry.programId)).toEqual(['d'])
	})
})

describe('nextTabIndex', () => {
	it('moves to the next tab with the left arrow, because the tabs run right to left', () => {
		expect(nextTabIndex('ArrowLeft', 0, 3)).toBe(1)
		expect(nextTabIndex('ArrowRight', 1, 3)).toBe(0)
	})

	it('wraps around at both ends', () => {
		expect(nextTabIndex('ArrowLeft', 2, 3)).toBe(0)
		expect(nextTabIndex('ArrowRight', 0, 3)).toBe(2)
	})

	it('jumps to the first and last tab', () => {
		expect(nextTabIndex('Home', 2, 3)).toBe(0)
		expect(nextTabIndex('End', 0, 3)).toBe(2)
	})

	it('ignores every other key', () => {
		expect(nextTabIndex('Enter', 0, 3)).toBeNull()
		expect(nextTabIndex('ArrowDown', 0, 3)).toBeNull()
	})
})

describe('withSnapshots', () => {
	it('adds the item as it was when the claim was sent once the inbox no longer lists it', () => {
		const sent = gift('b', 'AVAILABLE')
		const merged = withSnapshots([gift('a', 'AVAILABLE')], { b: sent })

		expect(merged.map((entry) => entry.programId)).toEqual(['a', 'b'])
		expect(merged[1]).toBe(sent)
	})

	it('prefers the live item when the inbox still lists it', () => {
		const live = gift('a', 'UNAVAILABLE')
		const merged = withSnapshots([live], { a: gift('a', 'AVAILABLE') })

		expect(merged).toEqual([live])
	})

	it('keeps a row alive after the server stops listing a gift it refused', () => {
		const merged = withSnapshots([gift('a', 'AVAILABLE')], {
			b: gift('b', 'AVAILABLE'),
		})
		const rows = rowsForTab('available', merged, ['a', 'b'], new Set(['b']))

		expect(rows.map((entry) => entry.programId)).toEqual(['a', 'b'])
	})
})

describe('focusTab', () => {
	it('names the tab of the gift that was asked for', () => {
		const items = [
			gift('a', 'AVAILABLE'),
			gift('c', 'CLAIMED', '2026-11-01T00:00:00.000Z'),
		]

		expect(focusTab(items, 'c')).toBe('claimed')
		expect(focusTab(items, 'a')).toBe('available')
	})

	it('has no tab for a gift that is not there or was not asked for', () => {
		expect(focusTab([gift('a', 'AVAILABLE')], 'x')).toBeUndefined()
		expect(focusTab([gift('a', 'AVAILABLE')], undefined)).toBeUndefined()
	})
})
