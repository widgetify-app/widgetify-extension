import { describe, expect, it } from 'bun:test'
import { formatGiftDay, isSameDay } from '../utils/gift-dates'

describe('formatGiftDay', () => {
	it('writes the Jalali day and month with Persian digits', () => {
		expect(formatGiftDay(new Date('2026-12-10T12:00:00.000Z'), 'Asia/Tehran')).toBe(
			'۱۹ آذر'
		)
		expect(formatGiftDay(new Date('2026-12-22T12:00:00.000Z'), 'Asia/Tehran')).toBe(
			'۱ دی'
		)
	})

	it('uses the day in the time zone the person chose', () => {
		const instant = new Date('2026-12-09T22:00:00.000Z')

		expect(formatGiftDay(instant, 'Asia/Tehran')).toBe('۱۹ آذر')
		expect(formatGiftDay(instant, 'America/Los_Angeles')).toBe('۱۸ آذر')
	})

	it('falls back to the device time zone for a name it does not know', () => {
		expect(
			formatGiftDay(new Date('2026-12-10T12:00:00.000Z'), 'Nowhere/Land')
		).toMatch(/^[۰-۹]+ \S+$/)
	})
})

describe('isSameDay', () => {
	it('is true inside one day of the chosen time zone', () => {
		expect(
			isSameDay(
				new Date('2026-12-03T10:00:00.000Z'),
				new Date('2026-12-03T20:00:00.000Z'),
				'Asia/Tehran'
			)
		).toBe(true)
	})

	it('is false across midnight of the chosen time zone', () => {
		expect(
			isSameDay(
				new Date('2026-12-03T20:00:00.000Z'),
				new Date('2026-12-03T21:00:00.000Z'),
				'Asia/Tehran'
			)
		).toBe(false)
	})

	it('is false for another day', () => {
		expect(
			isSameDay(
				new Date('2026-12-02T10:00:00.000Z'),
				new Date('2026-12-03T10:00:00.000Z'),
				'Asia/Tehran'
			)
		).toBe(false)
	})
})
