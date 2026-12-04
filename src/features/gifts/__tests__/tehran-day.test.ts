import { describe, expect, it } from 'bun:test'
import {
	nextRefreshAt,
	refreshDelay,
	nextTehranDayStart,
	tehranDayKey,
	REFRESH_CAP_MS,
} from '../utils/tehran-day'
import type { GiftInboxItem } from '@/services/gifts/gifts.interface'

const LAST_MS = Date.parse('2026-12-03T20:29:59.999Z')
const FIRST_MS = Date.parse('2026-12-03T20:30:00.000Z')

function daily(nextAt: string | null, repeat: 'DAILY' | 'ONCE' = 'DAILY'): GiftInboxItem {
	return {
		programId: 'a',
		kind: 'CAMPAIGN',
		repeat,
		status: 'CLAIMED',
		userTitle: 'a',
		userMessage: null,
		sourceLabel: null,
		instruction: null,
		coins: 1,
		proDays: 0,
		endsAt: null,
		nextAt,
		grant: null,
	}
}

describe('tehranDayKey', () => {
	it('is the Tehran day, switching exactly at Tehran midnight', () => {
		expect(tehranDayKey(LAST_MS)).toBe('2026-12-03')
		expect(tehranDayKey(FIRST_MS)).toBe('2026-12-04')
		expect(tehranDayKey(Date.parse('2026-12-03T00:00:00.000Z'))).toBe('2026-12-03')
	})

	it('does not depend on the time zone of the computer', () => {
		const saved = process.env.TZ

		for (const zone of [
			'America/Los_Angeles',
			'Pacific/Kiritimati',
			'Asia/Tehran',
			'UTC',
		]) {
			process.env.TZ = zone

			expect(tehranDayKey(LAST_MS)).toBe('2026-12-03')
			expect(tehranDayKey(FIRST_MS)).toBe('2026-12-04')
			expect(nextTehranDayStart(LAST_MS)).toBe(FIRST_MS)
		}

		if (saved === undefined) delete process.env.TZ
		else process.env.TZ = saved
	})
})

describe('nextTehranDayStart', () => {
	it('is the next Tehran midnight', () => {
		expect(nextTehranDayStart(LAST_MS)).toBe(FIRST_MS)
		expect(nextTehranDayStart(Date.parse('2026-12-03T10:00:00.000Z'))).toBe(FIRST_MS)
	})

	it('moves a full day on at midnight itself', () => {
		expect(nextTehranDayStart(FIRST_MS)).toBe(FIRST_MS + 24 * 60 * 60 * 1000)
	})
})

describe('nextRefreshAt', () => {
	const now = Date.parse('2026-12-03T10:00:00.000Z')

	it('has nothing to wait for without a daily gift', () => {
		expect(nextRefreshAt([], now)).toBeNull()
		expect(nextRefreshAt([daily(null, 'ONCE')], now)).toBeNull()
	})

	it('waits for the next Tehran day when a daily gift is there', () => {
		expect(nextRefreshAt([daily(null)], now)).toBe(FIRST_MS)
	})

	it('waits for a next time that comes sooner, and ignores one that has passed', () => {
		const sooner = '2026-12-03T12:00:00.000Z'

		expect(nextRefreshAt([daily(sooner)], now)).toBe(Date.parse(sooner))
		expect(nextRefreshAt([daily('2026-12-03T09:00:00.000Z')], now)).toBe(FIRST_MS)
	})
})

describe('refreshDelay', () => {
	it('waits until the target plus a short slack', () => {
		expect(refreshDelay(10_000, 4_000)).toBe(6_000 + 2_000)
	})

	it('never waits less than the slack for a target that has passed', () => {
		expect(refreshDelay(1_000, 9_000)).toBe(2_000)
	})

	it('caps a long wait, so a slept computer is checked again', () => {
		expect(refreshDelay(10 * 24 * 60 * 60 * 1000, 0)).toBe(REFRESH_CAP_MS)
	})
})
