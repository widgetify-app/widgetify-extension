import { describe, expect, it } from 'bun:test'
import type {
	GiftGrant,
	GiftInboxItem,
	GiftStatus,
} from '@/services/gifts/gifts.interface'
import { buildSection } from '../utils/section-model'

const NOW = new Date('2026-12-03T10:00:00.000Z')
const ZONE = 'Asia/Tehran'

function gift(
	programId: string,
	status: GiftStatus,
	extra: Partial<GiftInboxItem> = {}
): GiftInboxItem {
	return {
		programId,
		kind: 'CAMPAIGN',
		repeat: 'ONCE',
		status,
		userTitle: `هدیه ${programId}`,
		userMessage: null,
		sourceLabel: null,
		instruction: null,
		coins: 200,
		proDays: 0,
		endsAt: '2026-12-10T12:00:00.000Z',
		nextAt: null,
		grant: null,
		...extra,
	}
}

function grant(grantedAt: string, coins = 200, proDays = 0): GiftGrant {
	return {
		id: 'g',
		coins,
		proDays,
		vipEffect: proDays ? 'SET' : 'NONE',
		vipAfter: null,
		grantedAt,
	}
}

describe('buildSection', () => {
	it('is empty for an empty inbox', () => {
		expect(buildSection([], {}, NOW, ZONE, false)).toEqual({
			cards: [],
			earlier: [],
			claimableCount: 0,
		})
	})

	it('makes a card for each gift that can be claimed, with its reward and deadline', () => {
		const model = buildSection(
			[
				gift('a', 'AVAILABLE', { sourceLabel: 'کمپین' }),
				gift('b', 'AVAILABLE', { coins: 100, proDays: 3 }),
			],
			{},
			NOW,
			ZONE,
			false
		)

		expect(model.claimableCount).toBe(2)
		expect(model.cards[0]).toMatchObject({
			programId: 'a',
			sourceLabel: 'کمپین',
			coinsText: '۲۰۰ ویج‌کوین',
			proText: null,
			dateText: 'تا ۱۹ آذر',
			state: 'claimable',
			note: null,
		})
		expect(model.cards[1]).toMatchObject({
			coinsText: '۱۰۰ ویج‌کوین',
			proText: '۳ روز پرو',
		})
	})

	it('shows only the coins of a gift for a person with permanent Pro', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { coins: 100, proDays: 3 })],
			{},
			NOW,
			ZONE,
			true
		).cards

		expect(card.proText).toBeNull()
	})

	it('moves a claimed gift to the earlier list with what it brought', () => {
		const model = buildSection(
			[gift('a', 'CLAIMED', { grant: grant('2026-12-03T08:00:00.000Z', 200) })],
			{},
			NOW,
			ZONE,
			false
		)

		expect(model.cards).toEqual([])
		expect(model.earlier).toMatchObject([
			{
				programId: 'a',
				box: 'open',
				detail: 'گرفتی امروز · ۲۰۰ ویج‌کوین',
				justClaimed: false,
			},
		])
	})

	it('writes the date of an older claim', () => {
		const [row] = buildSection(
			[gift('a', 'CLAIMED', { grant: grant('2026-12-01T08:00:00.000Z', 100) })],
			{},
			NOW,
			ZONE,
			false
		).earlier

		expect(row.detail).toBe('گرفتی ۱۰ آذر · ۱۰۰ ویج‌کوین')
	})

	it('marks a gift claimed in this session as just claimed', () => {
		const [row] = buildSection(
			[gift('a', 'CLAIMED', { grant: grant('2026-12-03T08:00:00.000Z') })],
			{ a: 'CLAIMED' },
			NOW,
			ZONE,
			false
		).earlier

		expect(row.justClaimed).toBe(true)
	})

	it('lists the full and the ended gifts after the claimed ones', () => {
		const model = buildSection(
			[
				gift('u', 'UNAVAILABLE'),
				gift('e', 'EXPIRED', { endsAt: '2026-12-01T12:00:00.000Z' }),
				gift('c', 'CLAIMED', { grant: grant('2026-12-02T08:00:00.000Z') }),
			],
			{},
			NOW,
			ZONE,
			false
		)

		expect(model.earlier.map((row) => [row.programId, row.box])).toEqual([
			['c', 'open'],
			['u', 'unavailable'],
			['e', 'unavailable'],
		])
		expect(model.earlier[1].detail).toBe('ظرفیتش پر شد')
		expect(model.earlier[2].detail).toBe('مهلتش ۱۰ آذر تموم شد')
	})

	it('keeps a gift the server just refused as a card, with its answer', () => {
		const model = buildSection(
			[gift('a', 'UNAVAILABLE')],
			{ a: 'LIMIT_REACHED' },
			NOW,
			ZONE,
			false
		)

		expect(model.cards).toHaveLength(1)
		expect(model.cards[0]).toMatchObject({ state: 'refused', note: 'ظرفیتش پر شد' })
		expect(model.earlier).toEqual([])
		expect(model.claimableCount).toBe(0)
	})

	it('keeps a gift that must be retried as a card and counts it as claimable', () => {
		const model = buildSection(
			[gift('a', 'AVAILABLE')],
			{ a: 'RETRY_LATER' },
			NOW,
			ZONE,
			false
		)

		expect(model.cards[0]).toMatchObject({ state: 'retry', note: 'الان نشد' })
		expect(model.claimableCount).toBe(1)
	})
})

describe('buildSection for daily gifts', () => {
	it('says every day, once, on the card of a daily gift with no end', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { repeat: 'DAILY', endsAt: null })],
			{},
			NOW,
			ZONE,
			false
		).cards

		expect(card.dateText).toBe('هر روز یک بار')
	})

	it('says every day until when on the card of a daily gift with an end', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { repeat: 'DAILY' })],
			{},
			NOW,
			ZONE,
			false
		).cards

		expect(card.dateText).toBe('هر روز، تا ۱۹ آذر')
	})

	it('says claimed today and that it comes again tomorrow in the earlier list', () => {
		const [row] = buildSection(
			[
				gift('a', 'CLAIMED', {
					repeat: 'DAILY',
					endsAt: null,
					nextAt: '2026-12-03T20:30:00.000Z',
					grant: grant('2026-12-03T08:00:00.000Z', 50),
				}),
			],
			{},
			NOW,
			ZONE,
			false
		).earlier

		expect(row.detail).toBe('گرفتی امروز · ۵۰ ویج‌کوین، فردا دوباره')
	})

	it('says claimed today, comes again tomorrow in the earlier list whatever the local day is', () => {
		const [row] = buildSection(
			[
				gift('a', 'CLAIMED', {
					repeat: 'DAILY',
					endsAt: null,
					nextAt: '2026-12-03T20:30:00.000Z',
					grant: grant('2026-12-02T08:00:00.000Z', 50),
				}),
			],
			{},
			NOW,
			'Pacific/Kiritimati',
			false
		).earlier

		expect(row.detail).toBe('گرفتی امروز · ۵۰ ویج‌کوین، فردا دوباره')
	})

	it('says the limit for today is used up in the earlier list', () => {
		const [row] = buildSection(
			[
				gift('a', 'UNAVAILABLE', {
					repeat: 'DAILY',
					endsAt: null,
					nextAt: '2026-12-03T20:30:00.000Z',
				}),
			],
			{},
			NOW,
			ZONE,
			false
		).earlier

		expect(row.detail).toBe('ظرفیت امروز پر شد، فردا دوباره')
	})

	it('uses the same words on a card the server just refused for the limit of today', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { repeat: 'DAILY', endsAt: null })],
			{ a: 'LIMIT_REACHED' },
			NOW,
			ZONE,
			false
		).cards

		expect(card.note).toBe('ظرفیت امروز پر شد')
	})

	it('does not break on a gift with no end', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { endsAt: null })],
			{},
			NOW,
			ZONE,
			false
		).cards

		expect(card.dateText).toBe('')
	})
})
