import { describe, expect, it } from 'bun:test'
import {
	CLOSE_WAIT_SECONDS,
	closeWaitSeconds,
	VIEW_DELAY_MS,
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

describe('a repeated ad', () => {
	it('waits to close only the first time', () => {
		expect(closeWaitSeconds(false)).toBe(5)
		expect(closeWaitSeconds(true)).toBe(0)
	})

	it('counts a view after one second on screen', () => {
		expect(VIEW_DELAY_MS).toBe(1000)
	})

	it('drops the gift row when the coins ran out before this look', () => {
		const ended = { coins: 50, state: 'ENDED' } as const

		expect(featuredGiftLine(ended, undefined, true)).toBe('none')
		expect(featuredGiftLine(offer, 'LIMIT_REACHED', true)).toBe('full')
		expect(featuredGiftLine(offer, undefined, true)).toBe('offer')
	})
})

describe('featuredGiftLine', () => {
	it('has no line without a gift', () => {
		expect(featuredGiftLine(null, undefined, false)).toBe('none')
	})

	it('offers, waits and reports the answer of a claim', () => {
		expect(featuredGiftLine(offer, undefined, false)).toBe('offer')
		expect(featuredGiftLine(offer, 'PENDING', false)).toBe('pending')
		expect(featuredGiftLine(offer, 'RETRY_LATER', false)).toBe('later')
		expect(featuredGiftLine(offer, 'NOT_AVAILABLE', false)).toBe('later')
		expect(featuredGiftLine(offer, 'LIMIT_REACHED', false)).toBe('full')
		expect(featuredGiftLine(offer, 'ENDED', false)).toBe('full')
	})

	it('tells a claim made now from one made before', () => {
		const claimed = { coins: 50, state: 'CLAIMED' } as const

		expect(featuredGiftLine(claimed, 'CLAIMED', false)).toBe('added')
		expect(featuredGiftLine(claimed, undefined, false)).toBe('claimed')
		expect(featuredGiftLine(offer, 'ALREADY_CLAIMED', false)).toBe('claimed')
	})

	it('shows a full gift the server already ended', () => {
		expect(featuredGiftLine({ coins: 50, state: 'ENDED' }, undefined, false)).toBe(
			'full'
		)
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
