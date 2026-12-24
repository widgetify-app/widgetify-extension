import { describe, expect, it } from 'bun:test'
import {
	coversWico,
	noteMaxWidth,
	notePlace,
	WICO_ART_SPILL,
	wicoRight,
} from '../utils/wico-place'

const wide = { viewportWidth: 1400, barStartX: 1224, logoCenterX: 1200 }
const narrow = { viewportWidth: 500, barStartX: 492, logoCenterX: 470 }
const widestCard = { right: 8, width: 352 }

describe('wicoRight', () => {
	it('stands beside the logo when no card is open', () => {
		expect(wicoRight({ ...wide, card: null })).toBe(231)
	})

	it('keeps the snow around it clear of an open card', () => {
		const card = { right: 162, width: 352 }
		const right = wicoRight({ ...wide, card }) ?? 0

		expect(right - WICO_ART_SPILL).toBeGreaterThan(card.right + card.width)
	})

	it('still fits beside the widest card in a 500px window', () => {
		expect(wicoRight({ ...narrow, card: widestCard })).toBe(376)
	})

	it('hides when the card leaves no room on the bar', () => {
		const tiny = { viewportWidth: 400, barStartX: 392, logoCenterX: 370 }

		expect(wicoRight({ ...tiny, card: widestCard })).toBeNull()
	})
})

describe('coversWico', () => {
	const spot = { viewportWidth: 1366, viewportHeight: 650, right: 219, bottom: 63 }

	it('is true for a widget that reaches the place where Wico stands', () => {
		expect(coversWico({ left: 951, right: 1207, top: 316, bottom: 620 }, spot)).toBe(
			true
		)
	})

	it('is false for a widget above it or beside it', () => {
		expect(coversWico({ left: 951, right: 1207, top: 58, bottom: 362 }, spot)).toBe(
			false
		)
		expect(coversWico({ left: 687, right: 943, top: 316, bottom: 620 }, spot)).toBe(
			false
		)
	})
})

describe('notePlace', () => {
	it('centers the note over the head when there is room', () => {
		const spot = { viewportWidth: 1400, wicoRight: 231, besideCard: false }

		expect(notePlace(spot, 120)).toEqual({ right: 192, tailFromRight: 60 })
	})

	it('stays on the screen and keeps the tail over the head in a narrow window', () => {
		const spot = { viewportWidth: 500, wicoRight: 61, besideCard: false }

		expect(notePlace(spot, 240)).toEqual({ right: 8, tailFromRight: 74 })
	})

	it('never covers the card or leaves the screen beside a card at 500px', () => {
		const spot = { viewportWidth: 500, wicoRight: 376, besideCard: true }
		const width = noteMaxWidth(spot)
		const { right } = notePlace(spot, width)

		expect(right).toBeGreaterThan(widestCard.right + widestCard.width)
		expect(right + width).toBeLessThanOrEqual(492)
	})
})
