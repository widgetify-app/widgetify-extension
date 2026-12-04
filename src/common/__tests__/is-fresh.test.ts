import { describe, expect, it } from 'bun:test'
import { isFresh } from '../utils/is-fresh'

const MINUTE = 60_000

describe('isFresh', () => {
	it('is fresh inside the window', () => {
		expect(isFresh(1000, 1000 + 4 * MINUTE, 5 * MINUTE)).toBe(true)
	})

	it('is old once the window has passed', () => {
		expect(isFresh(1000, 1000 + 5 * MINUTE, 5 * MINUTE)).toBe(false)
	})

	it('is old when nothing was saved or the value is not a time', () => {
		expect(isFresh(null, 1000, MINUTE)).toBe(false)
		expect(isFresh(undefined, 1000, MINUTE)).toBe(false)
		expect(isFresh('1000', 1000, MINUTE)).toBe(false)
	})

	it('is old when the saved time is in the future, after the clock moved back', () => {
		expect(isFresh(5000, 1000, MINUTE)).toBe(false)
	})
})
