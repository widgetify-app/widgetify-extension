import { describe, expect, it } from 'bun:test'
import type { GiftInboxItem, GiftStatus } from '@/services/gifts/gifts.interface'
import {
	dismissGifts,
	isGiftHidden,
	isReminder,
	LAST_DAY_MS,
	normalizeDismissals,
	shouldShowGiftCard,
	visibleCardGifts,
} from '../utils/gift-card-rule'

const NOW = Date.parse('2026-12-03T12:00:00.000Z')
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

function gift(
	programId: string,
	endsInMs: number,
	status: GiftStatus = 'AVAILABLE'
): GiftInboxItem {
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
		endsAt: new Date(NOW + endsInMs).toISOString(),
		grant: null,
	}
}

describe('isGiftHidden', () => {
	it('keeps the last day at exactly 24 hours', () => {
		expect(LAST_DAY_MS).toBe(DAY)
	})

	it('shows a gift that was never dismissed, so a new gift brings the card back', () => {
		expect(isGiftHidden(gift('a', 5 * DAY), {}, NOW)).toBe(false)
	})

	it('hides a dismissed gift while its deadline is far away', () => {
		expect(isGiftHidden(gift('a', 5 * DAY), { a: NOW - HOUR }, NOW)).toBe(true)
	})

	it('shows a dismissed gift when the last 24 hours begin, exactly', () => {
		expect(isGiftHidden(gift('a', DAY), { a: NOW - 2 * DAY }, NOW)).toBe(false)
	})

	it('still hides it one millisecond before the last 24 hours begin', () => {
		expect(isGiftHidden(gift('a', DAY + 1), { a: NOW - 2 * DAY }, NOW)).toBe(true)
	})

	it('shows it again inside the last day when it was dismissed before the day began', () => {
		expect(isGiftHidden(gift('a', 3 * HOUR), { a: NOW - 3 * DAY }, NOW)).toBe(false)
	})

	it('hides it again once it was dismissed inside the last day', () => {
		expect(isGiftHidden(gift('a', 3 * HOUR), { a: NOW - HOUR }, NOW)).toBe(true)
	})

	it('treats a dismissal at the very start of the last day as inside it', () => {
		const dismissedAt = NOW + 3 * HOUR - DAY

		expect(isGiftHidden(gift('a', 3 * HOUR), { a: dismissedAt }, NOW)).toBe(true)
		expect(isGiftHidden(gift('a', 3 * HOUR), { a: dismissedAt - 1 }, NOW)).toBe(false)
	})

	it('hides a dismissed gift whose deadline has passed', () => {
		expect(isGiftHidden(gift('a', -HOUR), { a: NOW - 3 * DAY }, NOW)).toBe(true)
		expect(isGiftHidden(gift('a', 0), { a: NOW - 3 * DAY }, NOW)).toBe(true)
	})

	it('treats a dismissal from the future as made just now, so a clock change cannot bring it back', () => {
		expect(isGiftHidden(gift('a', 3 * HOUR), { a: NOW + 10 * DAY }, NOW)).toBe(true)
		expect(isGiftHidden(gift('a', 5 * DAY), { a: NOW + 10 * DAY }, NOW)).toBe(true)
	})

	it('hides a dismissed gift that has no readable deadline, and shows one never dismissed', () => {
		const broken = { ...gift('a', DAY), endsAt: 'not a date' }

		expect(isGiftHidden(broken, { a: NOW - DAY }, NOW)).toBe(true)
		expect(isGiftHidden(broken, {}, NOW)).toBe(false)
	})
})

describe('daily gifts on the card', () => {
	const MIDNIGHT = Date.parse('2026-12-03T20:30:00.000Z')

	function dailyGift(programId: string, endsAt: string | null = null): GiftInboxItem {
		return { ...gift(programId, 5 * DAY), repeat: 'DAILY', endsAt }
	}

	it('shows a daily gift that was never dismissed', () => {
		expect(isGiftHidden(dailyGift('a'), {}, NOW)).toBe(false)
	})

	it('hides it for the rest of the Tehran day it was dismissed on, not for ever', () => {
		expect(isGiftHidden(dailyGift('a'), { a: NOW - HOUR }, NOW)).toBe(true)
		expect(isGiftHidden(dailyGift('a'), { a: MIDNIGHT - 1 }, MIDNIGHT - 1)).toBe(true)
	})

	it('shows it again the moment the next Tehran day starts', () => {
		expect(isGiftHidden(dailyGift('a'), { a: MIDNIGHT - 1 }, MIDNIGHT)).toBe(false)
		expect(isGiftHidden(dailyGift('a'), { a: NOW - 3 * DAY }, NOW)).toBe(false)
	})

	it('does not care about the time zone of the computer', () => {
		const saved = process.env.TZ

		for (const zone of ['America/Los_Angeles', 'Pacific/Kiritimati']) {
			process.env.TZ = zone

			expect(isGiftHidden(dailyGift('a'), { a: MIDNIGHT - 1 }, MIDNIGHT - 1)).toBe(
				true
			)
			expect(isGiftHidden(dailyGift('a'), { a: MIDNIGHT - 1 }, MIDNIGHT)).toBe(
				false
			)
		}

		if (saved === undefined) delete process.env.TZ
		else process.env.TZ = saved
	})

	it('treats a dismissal from the future as made now', () => {
		expect(isGiftHidden(dailyGift('a'), { a: NOW + 10 * DAY }, NOW)).toBe(true)
	})

	it('has no last-day reminder, even with an end date inside 24 hours', () => {
		const ending = dailyGift('a', new Date(NOW + 3 * HOUR).toISOString())

		expect(isGiftHidden(ending, { a: NOW - 3 * DAY }, NOW)).toBe(false)
		expect(isGiftHidden(ending, { a: NOW - HOUR }, NOW)).toBe(true)
		expect(isReminder(ending, { a: NOW - 3 * DAY }, NOW)).toBe(false)
	})

	it('never counts a daily gift whose limit for today is used up', () => {
		const full = {
			...dailyGift('a'),
			status: 'UNAVAILABLE' as const,
			nextAt: '2026-12-03T20:30:00.000Z',
		}

		expect(
			visibleCardGifts([full, dailyGift('b')], {}, NOW).map(
				(entry) => entry.programId
			)
		).toEqual(['b'])
	})
})

describe('a once gift with no readable end', () => {
	it('is shown while never dismissed and hidden once dismissed', () => {
		const open = { ...gift('a', DAY), endsAt: null }

		expect(isGiftHidden(open, {}, NOW)).toBe(false)
		expect(isGiftHidden(open, { a: NOW - HOUR }, NOW)).toBe(true)
	})
})

describe('isReminder', () => {
	it('is a reminder only for a gift that returns in its last day after a dismissal', () => {
		expect(isReminder(gift('a', 3 * HOUR), { a: NOW - 3 * DAY }, NOW)).toBe(true)
	})

	it('is not a reminder for a new gift that arrives in its last day', () => {
		expect(isReminder(gift('a', 3 * HOUR), {}, NOW)).toBe(false)
	})

	it('is not a reminder while the gift is hidden', () => {
		expect(isReminder(gift('a', 3 * HOUR), { a: NOW - HOUR }, NOW)).toBe(false)
	})
})

describe('visibleCardGifts', () => {
	it('is empty for an empty inbox', () => {
		expect(visibleCardGifts([], {}, NOW)).toEqual([])
	})

	it('lists only available gifts that are not hidden, in the inbox order', () => {
		const items = [
			gift('a', 5 * DAY),
			gift('b', 5 * DAY, 'CLAIMED'),
			gift('c', 5 * DAY, 'UNAVAILABLE'),
			gift('d', 5 * DAY),
			gift('e', 5 * DAY, 'EXPIRED'),
		]

		expect(
			visibleCardGifts(items, { d: NOW - HOUR }, NOW).map(
				(entry) => entry.programId
			)
		).toEqual(['a'])
	})

	it('brings the card back for a new gift while an older one stays hidden', () => {
		const items = [gift('old', 5 * DAY), gift('new', 5 * DAY)]

		expect(
			visibleCardGifts(items, { old: NOW - HOUR }, NOW).map(
				(entry) => entry.programId
			)
		).toEqual(['new'])
	})
})

describe('dismissGifts', () => {
	it('stores the time for each dismissed gift', () => {
		const next = dismissGifts({}, ['a', 'b'], NOW, [gift('a', DAY), gift('b', DAY)])

		expect(next).toEqual({ a: NOW, b: NOW })
	})

	it('drops ids that are no longer in the inbox', () => {
		const next = dismissGifts({ gone: NOW - DAY, a: NOW - DAY }, ['a'], NOW, [
			gift('a', DAY),
		])

		expect(next).toEqual({ a: NOW })
	})

	it('keeps an older dismissal of a gift that is still in the inbox', () => {
		const next = dismissGifts({ a: NOW - DAY }, ['b'], NOW, [
			gift('a', DAY),
			gift('b', DAY),
		])

		expect(next).toEqual({ a: NOW - DAY, b: NOW })
	})

	it('keeps a stored time that is newer than the one being written, so two tabs do not undo each other', () => {
		const next = dismissGifts({ a: NOW + 5000 }, ['a'], NOW, [gift('a', DAY)])

		expect(next).toEqual({ a: NOW + 5000 })
	})

	it('does not store an id the inbox does not know', () => {
		expect(dismissGifts({}, ['ghost'], NOW, [gift('a', DAY)])).toEqual({})
	})

	it('does not change what it was given', () => {
		const before = { a: NOW - DAY }

		dismissGifts(before, ['a'], NOW, [gift('a', DAY)])

		expect(before).toEqual({ a: NOW - DAY })
	})
})

describe('normalizeDismissals', () => {
	it('reads a saved record', () => {
		expect(normalizeDismissals({ a: 5, b: 6 })).toEqual({ a: 5, b: 6 })
	})

	it('turns anything else into an empty record', () => {
		expect(normalizeDismissals(null)).toEqual({})
		expect(normalizeDismissals(undefined)).toEqual({})
		expect(normalizeDismissals('x')).toEqual({})
		expect(normalizeDismissals(['a'])).toEqual({})
		expect(normalizeDismissals(7)).toEqual({})
	})

	it('drops a value that is not a time', () => {
		expect(
			normalizeDismissals({ a: 'x', b: Number.NaN, c: -1, d: 9, e: null })
		).toEqual({ d: 9 })
	})
})

describe('shouldShowGiftCard', () => {
	const ready = {
		signedIn: true,
		inboxLoaded: true,
		inboxFailed: false,
		dismissalsLoaded: true,
		modalOpen: false,
		visibleCount: 1,
	}

	it('shows for a signed in person with a gift to show', () => {
		expect(shouldShowGiftCard(ready)).toBe(true)
	})

	it('stays hidden when signed out', () => {
		expect(shouldShowGiftCard({ ...ready, signedIn: false })).toBe(false)
	})

	it('stays hidden while the inbox loads and when it failed', () => {
		expect(shouldShowGiftCard({ ...ready, inboxLoaded: false })).toBe(false)
		expect(shouldShowGiftCard({ ...ready, inboxFailed: true })).toBe(false)
	})

	it('waits for the saved dismissals so a closed gift does not flash', () => {
		expect(shouldShowGiftCard({ ...ready, dismissalsLoaded: false })).toBe(false)
	})

	it('stays hidden while any modal is open', () => {
		expect(shouldShowGiftCard({ ...ready, modalOpen: true })).toBe(false)
	})

	it('stays hidden when there is no gift to show', () => {
		expect(shouldShowGiftCard({ ...ready, visibleCount: 0 })).toBe(false)
	})
})
