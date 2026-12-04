import { describe, expect, it } from 'bun:test'
import type {
	GiftGrant,
	GiftInboxItem,
	GiftStatus,
} from '@/services/gifts/gifts.interface'
import { buildSection } from '../utils/section-model'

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
		expect(buildSection([], {}, ZONE, false)).toEqual({
			cards: [],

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
			ZONE,
			true
		).cards

		expect(card.proText).toBeNull()
	})

	it('makes no card for a claimed, full or ended gift', () => {
		const model = buildSection(
			[
				gift('c', 'CLAIMED', { grant: grant('2026-12-02T08:00:00.000Z') }),
				gift('u', 'UNAVAILABLE'),
				gift('e', 'EXPIRED'),
			],
			{ c: 'CLAIMED' },
			ZONE,
			false
		)

		expect(model).toEqual({ cards: [], claimableCount: 0 })
	})

	it('keeps a gift the server just refused as a card, with its answer', () => {
		const model = buildSection(
			[gift('a', 'UNAVAILABLE')],
			{ a: 'LIMIT_REACHED' },
			ZONE,
			false
		)

		expect(model.cards).toHaveLength(1)
		expect(model.cards[0]).toMatchObject({ state: 'refused', note: 'ظرفیتش پر شد' })
		expect(model.claimableCount).toBe(0)
	})

	it('keeps a gift that must be retried as a card and counts it as claimable', () => {
		const model = buildSection(
			[gift('a', 'AVAILABLE')],
			{ a: 'RETRY_LATER' },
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
			ZONE,
			false
		).cards

		expect(card.dateText).toBe('هر روز یک بار')
	})

	it('says every day until when on the card of a daily gift with an end', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { repeat: 'DAILY' })],
			{},
			ZONE,
			false
		).cards

		expect(card.dateText).toBe('هر روز، تا ۱۹ آذر')
	})

	it('uses the same words on a card the server just refused for the limit of today', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { repeat: 'DAILY', endsAt: null })],
			{ a: 'LIMIT_REACHED' },
			ZONE,
			false
		).cards

		expect(card.note).toBe('ظرفیت امروز پر شد')
	})

	it('does not break on a gift with no end', () => {
		const [card] = buildSection(
			[gift('a', 'AVAILABLE', { endsAt: null })],
			{},
			ZONE,
			false
		).cards

		expect(card.dateText).toBe('')
	})
})
