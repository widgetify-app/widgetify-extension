import { describe, expect, it } from 'bun:test'
import type { GiftGrant, GiftInboxItem } from '@/services/gifts/gifts.interface'
import {
	cardCopy,
	formatCount,
	grantRewardParts,
	rewardParts,
	rewardText,
	sumRewards,
} from '../utils/reward-text'

function gift(programId: string, coins: number, proDays: number): GiftInboxItem {
	return {
		programId,
		kind: 'CAMPAIGN',
		repeat: 'ONCE',
		nextAt: null,
		status: 'AVAILABLE',
		userTitle: programId,
		userMessage: null,
		sourceLabel: null,
		instruction: null,
		coins,
		proDays,
		endsAt: '2026-12-10T00:00:00.000Z',
		grant: null,
	}
}

function grant(
	coins: number,
	proDays: number,
	vipEffect: GiftGrant['vipEffect']
): GiftGrant {
	return {
		id: 'g',
		coins,
		proDays,
		vipEffect,
		vipAfter: null,
		grantedAt: '2026-12-03T00:00:00.000Z',
	}
}

describe('formatCount', () => {
	it('writes Persian digits', () => {
		expect(formatCount(200)).toBe('۲۰۰')
		expect(formatCount(3)).toBe('۳')
	})

	it('groups thousands the way the profile does', () => {
		expect(formatCount(1440)).toBe('۱٬۴۴۰')
	})
})

describe('rewardParts', () => {
	it('keeps both rewards for a person without permanent Pro', () => {
		expect(rewardParts(gift('a', 100, 3), false)).toEqual({ coins: 100, proDays: 3 })
	})

	it('drops the Pro days for a person who has permanent Pro', () => {
		expect(rewardParts(gift('a', 100, 3), true)).toEqual({ coins: 100, proDays: 0 })
	})
})

describe('grantRewardParts', () => {
	it('counts the Pro days when they were set or added', () => {
		expect(grantRewardParts(grant(100, 3, 'SET'))).toEqual({ coins: 100, proDays: 3 })
		expect(grantRewardParts(grant(100, 3, 'EXTENDED'))).toEqual({
			coins: 100,
			proDays: 3,
		})
	})

	it('leaves the Pro days out when the person already had permanent Pro', () => {
		expect(grantRewardParts(grant(100, 3, 'ALREADY_PERMANENT'))).toEqual({
			coins: 100,
			proDays: 0,
		})
	})

	it('leaves the Pro days out when the gift had none', () => {
		expect(grantRewardParts(grant(100, 0, 'NONE'))).toEqual({
			coins: 100,
			proDays: 0,
		})
	})
})

describe('sumRewards', () => {
	it('adds up coins and days', () => {
		expect(
			sumRewards([
				{ coins: 100, proDays: 3 },
				{ coins: 50, proDays: 0 },
				{ coins: 0, proDays: 7 },
			])
		).toEqual({ coins: 150, proDays: 10 })
	})

	it('is zero for nothing', () => {
		expect(sumRewards([])).toEqual({ coins: 0, proDays: 0 })
	})
})

describe('rewardText', () => {
	it('names coins alone', () => {
		expect(rewardText({ coins: 200, proDays: 0 })).toBe('۲۰۰ ویج‌کوین')
	})

	it('names Pro days alone', () => {
		expect(rewardText({ coins: 0, proDays: 7 })).toBe('۷ روز پرو')
	})

	it('joins both with a Persian and', () => {
		expect(rewardText({ coins: 100, proDays: 3 })).toBe('۱۰۰ ویج‌کوین و ۳ روز پرو')
	})

	it('is empty when nothing is given', () => {
		expect(rewardText({ coins: 0, proDays: 0 })).toBe('')
	})
})

describe('cardCopy', () => {
	const none = new Set<string>()

	it('names one gift and its reward', () => {
		expect(cardCopy([gift('a', 200, 0)], none, false)).toEqual({
			title: 'یه هدیه برات رسیده',
			hint: '۲۰۰ ویج‌کوین',
		})
	})

	it('names both rewards of one gift', () => {
		expect(cardCopy([gift('a', 100, 3)], none, false).hint).toBe(
			'۱۰۰ ویج‌کوین و ۳ روز پرو'
		)
	})

	it('names only the coins of one gift for a person with permanent Pro', () => {
		expect(cardCopy([gift('a', 100, 3)], none, true).hint).toBe('۱۰۰ ویج‌کوین')
	})

	it('counts several gifts and asks the person to open them', () => {
		expect(
			cardCopy([gift('a', 1, 0), gift('b', 1, 0), gift('c', 1, 0)], none, false)
		).toEqual({
			title: '۳ تا هدیه برات رسیده',
			hint: 'بزن تا ببینی‌شون',
		})
	})

	it('reminds about the last day when every shown gift is a reminder', () => {
		expect(cardCopy([gift('a', 200, 0)], new Set(['a']), false)).toEqual({
			title: 'هدیه‌ت داره تموم می‌شه',
			hint: '۲۰۰ ویج‌کوین',
		})
		expect(
			cardCopy([gift('a', 1, 0), gift('b', 1, 0)], new Set(['a', 'b']), false)
		).toEqual({
			title: 'هدیه‌ت داره تموم می‌شه',
			hint: 'بزن تا ببینی‌شون',
		})
	})

	it('does not remind when only some of the shown gifts are reminders', () => {
		expect(
			cardCopy([gift('a', 1, 0), gift('b', 1, 0)], new Set(['a']), false).title
		).toBe('۲ تا هدیه برات رسیده')
	})
})
