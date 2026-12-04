import { describe, expect, it } from 'bun:test'
import type {
	GiftClaimResult,
	GiftClaimStatus,
	GiftGrant,
	GiftInboxItem,
	GiftStatus,
} from '@/services/gifts/gifts.interface'
import {
	describeClaims,
	isNewClaim,
	refusalChipText,
	rowViewOf,
	summarizeClaimAll,
} from '../utils/claim-outcome'

function gift(programId: string, status: GiftStatus): GiftInboxItem {
	return {
		programId,
		kind: 'CAMPAIGN',
		repeat: 'ONCE',
		nextAt: null,
		status,
		userTitle: `هدیه ${programId}`,
		userMessage: null,
		sourceLabel: null,
		instruction: null,
		coins: 100,
		proDays: 3,
		endsAt: '2026-12-10T00:00:00.000Z',
		grant: null,
	}
}

function grant(
	coins: number,
	proDays: number,
	vipEffect: GiftGrant['vipEffect'] = 'SET'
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

function result(
	programId: string,
	status: GiftClaimStatus,
	withGrant: GiftGrant | null = null
): GiftClaimResult {
	return { programId, status, grant: withGrant }
}

describe('rowViewOf', () => {
	it('lets a gift that can be claimed be claimed', () => {
		expect(rowViewOf(gift('a', 'AVAILABLE'), undefined)).toEqual({
			kind: 'claimable',
		})
	})

	it('shows a claimed gift as claimed, and as just claimed when this session did it', () => {
		expect(rowViewOf(gift('a', 'CLAIMED'), undefined)).toEqual({
			kind: 'claimed',
			justNow: false,
		})
		expect(rowViewOf(gift('a', 'CLAIMED'), 'CLAIMED')).toEqual({
			kind: 'claimed',
			justNow: true,
		})
		expect(rowViewOf(gift('a', 'CLAIMED'), 'ALREADY_CLAIMED')).toEqual({
			kind: 'claimed',
			justNow: true,
		})
	})

	it('prefers the inbox when it says claimed even though the answer was try later', () => {
		expect(rowViewOf(gift('a', 'CLAIMED'), 'RETRY_LATER')).toEqual({
			kind: 'claimed',
			justNow: false,
		})
	})

	it('shows what the server refused in the row', () => {
		expect(rowViewOf(gift('a', 'AVAILABLE'), 'LIMIT_REACHED')).toEqual({
			kind: 'refused',
			reason: 'LIMIT_REACHED',
		})
		expect(rowViewOf(gift('a', 'AVAILABLE'), 'ENDED')).toEqual({
			kind: 'refused',
			reason: 'ENDED',
		})
		expect(rowViewOf(gift('a', 'AVAILABLE'), 'NOT_AVAILABLE')).toEqual({
			kind: 'refused',
			reason: 'NOT_AVAILABLE',
		})
	})

	it('offers a retry after a try later answer', () => {
		expect(rowViewOf(gift('a', 'AVAILABLE'), 'RETRY_LATER')).toEqual({
			kind: 'retry',
		})
	})

	it('shows a gift that was already unavailable by the reason', () => {
		expect(rowViewOf(gift('a', 'UNAVAILABLE'), undefined)).toEqual({
			kind: 'unavailable',
			reason: 'LIMIT_REACHED',
		})
		expect(rowViewOf(gift('a', 'EXPIRED'), undefined)).toEqual({
			kind: 'unavailable',
			reason: 'ENDED',
		})
	})

	it('keeps a refused answer on a row even when the inbox then moved it to unavailable', () => {
		expect(rowViewOf(gift('a', 'UNAVAILABLE'), 'ENDED')).toEqual({
			kind: 'refused',
			reason: 'ENDED',
		})
	})
})

describe('refusalChipText', () => {
	it('names the three reasons', () => {
		expect(refusalChipText('LIMIT_REACHED', false)).toBe('ظرفیتش پر شد')
		expect(refusalChipText('ENDED', false)).toBe('مهلتش تموم شد')
		expect(refusalChipText('NOT_AVAILABLE', false)).toBe('در دسترس نیست')
	})
})

describe('refusalChipText for a daily gift', () => {
	it('says the limit for today is used up', () => {
		expect(refusalChipText('LIMIT_REACHED', true)).toBe('ظرفیت امروز پر شد')
		expect(refusalChipText('ENDED', true)).toBe('مهلتش تموم شد')
	})
})

describe('describeClaims for a daily gift', () => {
	it('says the limit for today is used up and that it comes back tomorrow', () => {
		const daily = [{ ...gift('a', 'AVAILABLE'), repeat: 'DAILY' as const }]

		expect(describeClaims([result('a', 'LIMIT_REACHED')], daily, false)).toEqual([
			{ tone: 'warning', message: 'هدیه a: ظرفیت امروز پر شد، فردا دوباره' },
		])
	})
})

describe('summarizeClaimAll', () => {
	it('counts every one of the six statuses', () => {
		const summary = summarizeClaimAll([
			result('a', 'CLAIMED', grant(200, 0, 'NONE')),
			result('b', 'ALREADY_CLAIMED', grant(50, 0, 'NONE')),
			result('c', 'NOT_AVAILABLE'),
			result('d', 'ENDED'),
			result('e', 'LIMIT_REACHED'),
			result('f', 'RETRY_LATER'),
		])

		expect(summary).toEqual({
			total: 6,
			count: 2,
			coins: 200,
			proDays: 0,
			retry: 1,
		})
	})

	it('adds up coins and Pro days of what was just claimed', () => {
		const summary = summarizeClaimAll([
			result('a', 'CLAIMED', grant(200, 0, 'NONE')),
			result('b', 'CLAIMED', grant(0, 7, 'EXTENDED')),
		])

		expect(summary).toEqual({ total: 2, count: 2, coins: 200, proDays: 7, retry: 0 })
	})

	it('does not count Pro days that were not applied', () => {
		expect(
			summarizeClaimAll([
				result('a', 'CLAIMED', grant(100, 3, 'ALREADY_PERMANENT')),
			]).proDays
		).toBe(0)
	})

	it('does not count a claim that came without a grant towards the totals', () => {
		expect(summarizeClaimAll([result('a', 'CLAIMED')])).toEqual({
			total: 1,
			count: 1,
			coins: 0,
			proDays: 0,
			retry: 0,
		})
	})

	it('is all zeros for nothing', () => {
		expect(summarizeClaimAll([])).toEqual({
			total: 0,
			count: 0,
			coins: 0,
			proDays: 0,
			retry: 0,
		})
	})
})

describe('describeClaims', () => {
	const items = [gift('a', 'AVAILABLE'), gift('b', 'AVAILABLE'), gift('c', 'AVAILABLE')]

	it('says what one claim brought', () => {
		expect(
			describeClaims([result('a', 'CLAIMED', grant(100, 3))], items, false)
		).toEqual([{ tone: 'success', message: '۱۰۰ ویج‌کوین و ۳ روز پرو گرفتی' }])
	})

	it('says what several claims brought together', () => {
		const toasts = describeClaims(
			[
				result('a', 'CLAIMED', grant(200, 0, 'NONE')),
				result('b', 'CLAIMED', grant(0, 7)),
			],
			items,
			false
		)

		expect(toasts).toEqual([
			{ tone: 'success', message: '۲ هدیه گرفتی: ۲۰۰ ویج‌کوین و ۷ روز پرو' },
		])
	})

	it('names the gift the server refused', () => {
		expect(describeClaims([result('a', 'LIMIT_REACHED')], items, false)).toEqual([
			{ tone: 'warning', message: 'هدیه a پر شده بود' },
		])
		expect(describeClaims([result('a', 'ENDED')], items, false)).toEqual([
			{ tone: 'warning', message: 'هدیه a تموم شده بود' },
		])
		expect(describeClaims([result('a', 'NOT_AVAILABLE')], items, false)).toEqual([
			{ tone: 'warning', message: 'هدیه a در دسترس نیست' },
		])
	})

	it('asks to try again later', () => {
		expect(describeClaims([result('a', 'RETRY_LATER')], items, false)).toEqual([
			{ tone: 'error', message: 'الان نشد، چند لحظه بعد دوباره امتحان کن' },
		])
	})

	it('gives the success first, then each failure, and says try later once', () => {
		const toasts = describeClaims(
			[
				result('a', 'CLAIMED', grant(200, 0, 'NONE')),
				result('b', 'LIMIT_REACHED'),
				result('c', 'RETRY_LATER'),
				result('d', 'RETRY_LATER'),
			],
			[...items, gift('d', 'AVAILABLE')],
			false
		)

		expect(toasts.map((toast) => toast.tone)).toEqual(['success', 'warning', 'error'])
	})

	it('falls back to the gift rewards when the grant is missing, and skips Pro for permanent Pro', () => {
		expect(describeClaims([result('a', 'CLAIMED')], items, false)[0].message).toBe(
			'۱۰۰ ویج‌کوین و ۳ روز پرو گرفتی'
		)
		expect(describeClaims([result('a', 'CLAIMED')], items, true)[0].message).toBe(
			'۱۰۰ ویج‌کوین گرفتی'
		)
	})

	it('sends one warning with the count when two or more gifts were refused', () => {
		const toasts = describeClaims(
			[
				result('a', 'LIMIT_REACHED'),
				result('b', 'ENDED'),
				result('c', 'NOT_AVAILABLE'),
			],
			items,
			false
		)

		expect(toasts).toEqual([
			{ tone: 'warning', message: '۳ تا از هدیه‌ها دیگه قابل دریافت نبودن' },
		])
	})

	it('keeps the title toast for exactly one refused gift among claims', () => {
		const toasts = describeClaims(
			[result('a', 'CLAIMED', grant(200, 0, 'NONE')), result('b', 'ENDED')],
			items,
			false
		)

		expect(toasts.map((toast) => toast.tone)).toEqual(['success', 'warning'])
		expect(toasts[1].message).toBe('هدیه b تموم شده بود')
	})

	it('says it was received before for an already claimed answer, without any reward', () => {
		expect(
			describeClaims([result('a', 'ALREADY_CLAIMED', grant(100, 3))], items, false)
		).toEqual([{ tone: 'info', message: 'قبلا گرفته بودیش' }])
	})

	it('leaves an already claimed gift out of the totals of a claim', () => {
		const toasts = describeClaims(
			[
				result('a', 'CLAIMED', grant(200, 0, 'NONE')),
				result('b', 'ALREADY_CLAIMED', grant(50, 0, 'NONE')),
			],
			items,
			false
		)

		expect(toasts).toEqual([
			{ tone: 'success', message: '۲۰۰ ویج‌کوین گرفتی' },
			{ tone: 'info', message: 'قبلا گرفته بودیش' },
		])
	})

	it('says nothing for nothing', () => {
		expect(describeClaims([], items, false)).toEqual([])
	})
})

describe('isNewClaim', () => {
	it('is true only for a grant made by this claim', () => {
		expect(isNewClaim('CLAIMED')).toBe(true)
		expect(isNewClaim('ALREADY_CLAIMED')).toBe(false)
		expect(isNewClaim('RETRY_LATER')).toBe(false)
		expect(isNewClaim('LIMIT_REACHED')).toBe(false)
	})
})
