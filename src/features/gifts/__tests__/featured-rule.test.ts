import { describe, expect, it } from 'bun:test'
import {
	CLOSE_WAIT_SECONDS,
	featuredGiftLine,
	needsDarkText,
	nextSecond,
	closeRingValue,
} from '../utils/featured-rule'

const offer = { coins: 50, state: 'AVAILABLE' } as const

describe('the close countdown', () => {
	it('starts at five seconds', () => {
		expect(CLOSE_WAIT_SECONDS).toBe(5)
	})

	it('counts only while the tab is visible and stops at zero', () => {
		expect(nextSecond(5, true)).toBe(4)
		expect(nextSecond(5, false)).toBe(5)
		expect(nextSecond(0, true)).toBe(0)
	})
})

describe('featuredGiftLine', () => {
	it('has no line without a gift', () => {
		expect(featuredGiftLine(null, undefined)).toBe('none')
	})

	it('offers, waits and reports the answer of a claim', () => {
		expect(featuredGiftLine(offer, undefined)).toBe('offer')
		expect(featuredGiftLine(offer, 'PENDING')).toBe('pending')
		expect(featuredGiftLine(offer, 'RETRY_LATER')).toBe('later')
		expect(featuredGiftLine(offer, 'NOT_AVAILABLE')).toBe('later')
		expect(featuredGiftLine(offer, 'LIMIT_REACHED')).toBe('full')
		expect(featuredGiftLine(offer, 'ENDED')).toBe('full')
	})

	it('tells a claim made now from one made before', () => {
		const claimed = { coins: 50, state: 'CLAIMED' } as const

		expect(featuredGiftLine(claimed, 'CLAIMED')).toBe('added')
		expect(featuredGiftLine(claimed, undefined)).toBe('claimed')
		expect(featuredGiftLine(offer, 'ALREADY_CLAIMED')).toBe('claimed')
	})

	it('shows a full gift the server already ended', () => {
		expect(featuredGiftLine({ coins: 50, state: 'ENDED' }, undefined)).toBe('full')
	})
})

describe('needsDarkText', () => {
	it('keeps white text on a dark or a strong colour', () => {
		expect(needsDarkText('#6b3f2a')).toBe(false)
		expect(needsDarkText('#536dfe')).toBe(false)
		expect(needsDarkText('#000000')).toBe(false)
	})

	it('turns dark when white is hard to read', () => {
		expect(needsDarkText('#ffd54f')).toBe(true)
		expect(needsDarkText('#ffffff')).toBe(true)
	})
})

describe('closeRingValue', () => {
	it('starts full and drains with the seconds left', () => {
		expect(closeRingValue(CLOSE_WAIT_SECONDS)).toBe(100)
		expect(closeRingValue(2)).toBe(40)
		expect(closeRingValue(0)).toBe(0)
	})
})
