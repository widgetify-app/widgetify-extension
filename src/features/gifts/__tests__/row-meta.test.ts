import { describe, expect, it } from 'bun:test'
import type { GiftInboxItem, GiftStatus } from '@/services/gifts/gifts.interface'
import { isDailyLimit, rowMeta, scheduleText } from '../utils/row-meta'
import type { RowView } from '../utils/claim-outcome'

const NOW = new Date('2026-12-03T10:00:00.000Z')
const ZONE = 'Asia/Tehran'

function gift(status: GiftStatus, extra: Partial<GiftInboxItem> = {}): GiftInboxItem {
	return {
		programId: 'a',
		kind: 'CAMPAIGN',
		repeat: 'ONCE',
		status,
		userTitle: 'a',
		userMessage: null,
		sourceLabel: null,
		instruction: null,
		coins: 100,
		proDays: 0,
		endsAt: '2026-12-10T12:00:00.000Z',
		nextAt: null,
		grant: null,
		...extra,
	}
}

const claimable: RowView = { kind: 'claimable' }

describe('scheduleText', () => {
	it('says until when for a once gift, and until it ended for one that is over', () => {
		expect(scheduleText(gift('AVAILABLE'), false, ZONE)).toBe('تا ۱۹ آذر')
		expect(scheduleText(gift('EXPIRED'), true, ZONE)).toBe('تا ۱۹ آذر بود')
	})

	it('says nothing for a once gift with no end', () => {
		expect(scheduleText(gift('AVAILABLE', { endsAt: null }), false, ZONE)).toBeNull()
	})

	it('says every day, once, for a daily gift with no end', () => {
		expect(
			scheduleText(
				gift('AVAILABLE', { repeat: 'DAILY', endsAt: null }),
				false,
				ZONE
			)
		).toBe('هر روز یک بار')
	})

	it('says every day until when for a daily gift with an end', () => {
		expect(scheduleText(gift('AVAILABLE', { repeat: 'DAILY' }), false, ZONE)).toBe(
			'هر روز، تا ۱۹ آذر'
		)
	})
})

describe('isDailyLimit', () => {
	it('is true for a daily gift that is full today, by the inbox or by the answer', () => {
		const daily = gift('UNAVAILABLE', {
			repeat: 'DAILY',
			nextAt: '2026-12-03T20:30:00.000Z',
		})

		expect(
			isDailyLimit(daily, { kind: 'unavailable', reason: 'LIMIT_REACHED' })
		).toBe(true)
		expect(
			isDailyLimit(gift('AVAILABLE', { repeat: 'DAILY' }), {
				kind: 'refused',
				reason: 'LIMIT_REACHED',
			})
		).toBe(true)
	})

	it('is false for a once gift and for a daily gift that is full for good', () => {
		expect(
			isDailyLimit(gift('UNAVAILABLE'), {
				kind: 'unavailable',
				reason: 'LIMIT_REACHED',
			})
		).toBe(false)
		expect(
			isDailyLimit(gift('UNAVAILABLE', { repeat: 'DAILY' }), {
				kind: 'unavailable',
				reason: 'LIMIT_REACHED',
			})
		).toBe(false)
		expect(
			isDailyLimit(gift('AVAILABLE', { repeat: 'DAILY' }), {
				kind: 'refused',
				reason: 'ENDED',
			})
		).toBe(false)
	})
})

describe('rowMeta', () => {
	it('shows the schedule of a gift that can be claimed', () => {
		expect(rowMeta(gift('AVAILABLE'), claimable, false, ZONE, NOW)).toEqual({
			kind: 'date',
			text: 'تا ۱۹ آذر',
		})
		expect(
			rowMeta(
				gift('AVAILABLE', { repeat: 'DAILY', endsAt: null }),
				claimable,
				false,
				ZONE,
				NOW
			)
		).toEqual({
			kind: 'date',
			text: 'هر روز یک بار',
		})
	})

	it('says claimed today, and that it comes again tomorrow when there is a next time', () => {
		const grant = {
			id: 'g',
			coins: 1,
			proDays: 0,
			vipEffect: 'NONE' as const,
			vipAfter: null,
			grantedAt: '2026-12-03T08:00:00.000Z',
		}
		const view: RowView = { kind: 'claimed', justNow: false }

		expect(rowMeta(gift('CLAIMED', { grant }), view, false, ZONE, NOW)).toEqual({
			kind: 'claimed',
			text: 'گرفتی امروز',
		})
		expect(
			rowMeta(
				gift('CLAIMED', {
					grant,
					repeat: 'DAILY',
					nextAt: '2026-12-03T20:30:00.000Z',
				}),
				view,
				false,
				ZONE,
				NOW
			)
		).toEqual({ kind: 'claimed', text: 'گرفتی امروز، فردا دوباره' })
	})

	it('says claimed today, comes again tomorrow for a daily gift whatever the local day is', () => {
		const grant = {
			id: 'g',
			coins: 1,
			proDays: 0,
			vipEffect: 'NONE' as const,
			vipAfter: null,
			grantedAt: '2026-12-02T08:00:00.000Z',
		}
		const item = gift('CLAIMED', {
			grant,
			repeat: 'DAILY',
			nextAt: '2026-12-03T20:30:00.000Z',
		})

		expect(
			rowMeta(item, { kind: 'claimed', justNow: false }, false, ZONE, NOW)?.text
		).toBe('گرفتی امروز، فردا دوباره')
		expect(
			rowMeta(
				item,
				{ kind: 'claimed', justNow: false },
				false,
				'Pacific/Kiritimati',
				NOW
			)?.text
		).toBe('گرفتی امروز، فردا دوباره')
	})

	it('says the limit for today is used up and that it comes again tomorrow', () => {
		const item = gift('UNAVAILABLE', {
			repeat: 'DAILY',
			nextAt: '2026-12-03T20:30:00.000Z',
		})

		expect(
			rowMeta(
				item,
				{ kind: 'unavailable', reason: 'LIMIT_REACHED' },
				false,
				ZONE,
				NOW
			)
		).toEqual({
			kind: 'note',
			text: 'ظرفیت امروز پر شد، فردا دوباره',
		})
		expect(
			rowMeta(
				gift('AVAILABLE', { repeat: 'DAILY' }),
				{ kind: 'refused', reason: 'LIMIT_REACHED' },
				false,
				ZONE,
				NOW
			)?.text
		).toBe('ظرفیت امروز پر شد، فردا دوباره')
	})

	it('keeps the try later and permanent Pro notes', () => {
		expect(rowMeta(gift('AVAILABLE'), { kind: 'retry' }, false, ZONE, NOW)).toEqual({
			kind: 'retry',
			text: 'الان نشد',
		})
		expect(
			rowMeta(gift('AVAILABLE', { proDays: 3 }), claimable, true, ZONE, NOW)?.kind
		).toBe('note')
	})

	it('has no line for a once gift with no end', () => {
		expect(
			rowMeta(gift('AVAILABLE', { endsAt: null }), claimable, false, ZONE, NOW)
		).toBeNull()
	})
})
