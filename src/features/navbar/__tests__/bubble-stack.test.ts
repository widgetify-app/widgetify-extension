import { describe, expect, it } from 'bun:test'
import { GRACE_MS, stackLayout, stackNext } from '../utils/bubble-stack'

describe('stackLayout', () => {
	it('shows nothing when no card shows', () => {
		expect(stackLayout(false, false)).toEqual({ front: null, behind: null })
	})

	it('puts the gift in front and the promo behind when both show', () => {
		expect(stackLayout(true, true)).toEqual({ front: 'gift', behind: 'promo' })
	})

	it('shows a single card in front with nothing behind it', () => {
		expect(stackLayout(true, false)).toEqual({ front: 'gift', behind: null })
		expect(stackLayout(false, true)).toEqual({ front: 'promo', behind: null })
	})

	it('brings the promo forward when the gift is closed, and leaves the gift when the promo is closed', () => {
		expect(stackLayout(false, true).front).toBe('promo')
		expect(stackLayout(true, false).front).toBe('gift')
	})
})

describe('stackNext', () => {
	it('opens on hover, focus and a press of the peek', () => {
		expect(stackNext(false, 'hover-in', true)).toBe(true)
		expect(stackNext(false, 'focus-in', true)).toBe(true)
		expect(stackNext(false, 'press-peek', true)).toBe(true)
	})

	it('toggles with a press, which is how touch works', () => {
		expect(stackNext(true, 'press-peek', true)).toBe(false)
	})

	it('closes when the pointer leaves, focus leaves, Escape is pressed or the chevron is pressed', () => {
		for (const event of [
			'hover-out',
			'focus-out',
			'escape',
			'press-chevron',
		] as const) {
			expect(stackNext(true, event, true)).toBe(false)
		}
	})

	it('never opens when there is no card behind', () => {
		for (const event of ['hover-in', 'focus-in', 'press-peek'] as const) {
			expect(stackNext(false, event, false)).toBe(false)
		}
	})

	it('closes when the card behind goes away while open', () => {
		expect(stackNext(true, 'hover-in', false)).toBe(false)
	})

	it('has a short grace delay before a leave closes it', () => {
		expect(GRACE_MS).toBeGreaterThan(0)
		expect(GRACE_MS).toBeLessThanOrEqual(400)
	})
})
