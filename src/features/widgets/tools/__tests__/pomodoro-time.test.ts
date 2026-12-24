import { describe, expect, it } from 'bun:test'
import { formatTimer, stepDuration } from '../utils/pomodoro-time'

describe('formatTimer', () => {
	it('pads minutes and seconds', () => {
		expect(formatTimer(475)).toBe('07:55')
		expect(formatTimer(1500)).toBe('25:00')
	})
})

describe('stepDuration', () => {
	it('moves a whole step at a time', () => {
		expect(stepDuration(25, 5, 5, 90)).toBe(30)
		expect(stepDuration(25, -5, 5, 90)).toBe(20)
		expect(stepDuration(5, 1, 1, 30)).toBe(6)
	})

	it('snaps an odd stored value onto the steps', () => {
		expect(stepDuration(27, 5, 5, 90)).toBe(30)
		expect(stepDuration(27, -5, 5, 90)).toBe(25)
	})

	it('stops at the limits', () => {
		expect(stepDuration(90, 5, 5, 90)).toBe(90)
		expect(stepDuration(5, -5, 5, 90)).toBe(5)
		expect(stepDuration(1, -1, 1, 30)).toBe(1)
	})
})
