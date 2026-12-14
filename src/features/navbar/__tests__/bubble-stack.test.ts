import { describe, expect, it } from 'bun:test'
import { GRACE_MS, stackLayout, stackNext } from '../utils/bubble-stack'

describe('stackLayout', () => {
	const cards = (
		gift: boolean,
		featured: boolean,
		promo: boolean,
		picked: 'gift' | 'featured' | 'promo' | null = null
	) => stackLayout({ gift, featured, promo, picked })

	it('shows nothing when no card shows', () => {
		expect(cards(false, false, false)).toEqual({
			front: null,
			behind: null,
			press: null,
		})
	})

	it('opens the promo above the own gift card when there is no ad', () => {
		expect(cards(true, false, true)).toEqual({
			front: 'gift',
			behind: 'promo',
			press: 'open',
		})
	})

	it('puts the featured card before the own gift card', () => {
		expect(cards(true, true, false)).toEqual({
			front: 'featured',
			behind: 'gift',
			press: 'swap',
		})
		expect(cards(true, true, false, 'gift')).toEqual({
			front: 'gift',
			behind: 'featured',
			press: 'swap',
		})
	})

	it('walks a stack of three one card at a time, featured first', () => {
		const picks = [null, 'gift', 'promo', 'featured'] as const
		const walk = picks.map((picked) => cards(true, true, true, picked))

		expect(walk.map((layout) => layout.front)).toEqual([
			'featured',
			'gift',
			'promo',
			'featured',
		])
		expect(walk.map((layout) => layout.behind)).toEqual([
			'gift',
			'promo',
			'featured',
			'gift',
		])
		expect(walk.every((layout) => layout.press === 'swap')).toBe(true)
	})

	it('swaps the featured card and the promo', () => {
		expect(cards(false, true, true).front).toBe('featured')
		expect(cards(false, true, true, 'promo')).toEqual({
			front: 'promo',
			behind: 'featured',
			press: 'swap',
		})
	})

	it('brings the featured card back when the picked card goes away', () => {
		expect(cards(false, true, true, 'gift').front).toBe('featured')
		expect(cards(true, true, false, 'promo').front).toBe('featured')
	})

	it('shows a single card in front with nothing behind it, whatever was picked', () => {
		expect(cards(true, false, false, 'promo').front).toBe('gift')
		expect(cards(false, true, false, 'gift')).toEqual({
			front: 'featured',
			behind: null,
			press: null,
		})
		expect(cards(false, false, true, 'featured')).toEqual({
			front: 'promo',
			behind: null,
			press: null,
		})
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
