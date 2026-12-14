import { describe, expect, it } from 'bun:test'
import {
	BUBBLE_EDGE_MARGIN,
	BUBBLE_START_OVERHANG,
	bubbleAnchor,
	bubbleWidth,
	featuredPictureHeight,
	fitPictureHeight,
	promoPictureHeight,
	promoShift,
	TAIL_HEIGHT,
	TAIL_MIN_FROM_EDGE,
} from '../utils/bubble-anchor'

const BAR_TOP_GAP = 6

function openAnchor(
	viewportWidth: number,
	over: Partial<Parameters<typeof bubbleAnchor>[0]> = {}
) {
	const barWidth = Math.min(viewportWidth, 1080)
	const padding = viewportWidth >= 1024 ? 16 : viewportWidth >= 768 ? 32 : 8
	const barRightX = (viewportWidth + barWidth) / 2 - padding
	const logoCenterX = barRightX - 4 - 8 - 16

	return bubbleAnchor({
		viewportWidth,
		mode: 'open',
		cardWidth: 300,
		barStartX: barRightX,
		logoCenterX,
		handleCenterX: viewportWidth / 2,
		anchorTopFromBottom: 64,
		...over,
	})
}

describe('bubbleWidth', () => {
	it('keeps the card width on a wide window', () => {
		expect(bubbleWidth(300, 1366)).toBe(300)
		expect(bubbleWidth(352, 2560)).toBe(352)
	})

	it('never goes wider than the window minus 16px', () => {
		expect(bubbleWidth(352, 500)).toBe(352)
		expect(bubbleWidth(352, 360)).toBe(344)
		expect(bubbleWidth(300, 300)).toBe(284)
	})
})

describe('bubbleAnchor, bar open', () => {
	it('puts the start edge 14px past the bar start edge and the tail on the logo centre', () => {
		for (const width of [640, 1024, 1366, 1920, 2560]) {
			const barStart = (width + Math.min(width, 1080)) / 2 - 16
			const logo = barStart - 28
			const anchor = bubbleAnchor({
				viewportWidth: width,
				mode: 'open',
				cardWidth: 300,
				barStartX: barStart,
				logoCenterX: logo,
				handleCenterX: width / 2,
				anchorTopFromBottom: 64,
			})
			const startEdge = width - anchor.right

			expect(BUBBLE_START_OVERHANG).toBe(14)
			expect(startEdge).toBe(Math.min(barStart + 14, width - BUBBLE_EDGE_MARGIN))
			expect(startEdge - anchor.tailFromStart).toBe(logo)
		}
	})

	it('sits above the bar with the gap and the tail height', () => {
		expect(openAnchor(1366).bottom).toBe(64 + BAR_TOP_GAP + TAIL_HEIGHT)
	})

	it('clamps the card inside the window at the start edge', () => {
		const anchor = openAnchor(500, { barStartX: 500, logoCenterX: 470 })

		expect(500 - anchor.right).toBeGreaterThanOrEqual(0)
		expect(anchor.right).toBe(BUBBLE_EDGE_MARGIN)
	})

	it('clamps the card inside the window at the far edge', () => {
		const anchor = openAnchor(500, {
			barStartX: 330,
			logoCenterX: 300,
			cardWidth: 352,
		})

		expect(500 - anchor.right - anchor.width).toBeGreaterThanOrEqual(
			BUBBLE_EDGE_MARGIN
		)
	})

	it('keeps the tail inside the card when the logo is outside it', () => {
		const anchor = openAnchor(500, { logoCenterX: 20 })

		expect(anchor.tailFromStart).toBeLessThanOrEqual(
			anchor.width - TAIL_MIN_FROM_EDGE
		)
		expect(anchor.tailFromStart).toBeGreaterThanOrEqual(TAIL_MIN_FROM_EDGE)
	})

	it('narrows the card on a 360px window and stays inside it', () => {
		const anchor = openAnchor(360, {
			barStartX: 352,
			logoCenterX: 324,
			cardWidth: 352,
		})

		expect(anchor.width).toBe(344)
		expect(anchor.right).toBeGreaterThanOrEqual(BUBBLE_EDGE_MARGIN)
		expect(360 - anchor.right - anchor.width).toBeGreaterThanOrEqual(
			BUBBLE_EDGE_MARGIN
		)
	})
})

describe('bubbleAnchor, bar closed', () => {
	function closed(width: number, over = {}) {
		return bubbleAnchor({
			viewportWidth: width,
			mode: 'closed',
			cardWidth: 300,
			barStartX: 0,
			logoCenterX: 0,
			handleCenterX: width / 2,
			anchorTopFromBottom: 24,
			...over,
		})
	}

	it('centres the card above the handle with the tail at its centre', () => {
		for (const width of [500, 640, 1024, 1366, 1920, 2560]) {
			const anchor = closed(width)

			expect(width - anchor.right - anchor.width / 2).toBe(width / 2)
			expect(anchor.tailFromStart).toBe(anchor.width / 2)
		}
	})

	it('sits above the handle', () => {
		expect(closed(1366).bottom).toBe(24 + BAR_TOP_GAP + TAIL_HEIGHT)
	})

	it('clamps a card that would run out of a narrow window', () => {
		const anchor = closed(320, { handleCenterX: 40 })

		expect(anchor.right).toBeLessThanOrEqual(320 - BUBBLE_EDGE_MARGIN)
		expect(320 - anchor.right - anchor.width).toBeGreaterThanOrEqual(
			BUBBLE_EDGE_MARGIN
		)
		expect(anchor.tailFromStart).toBeGreaterThanOrEqual(TAIL_MIN_FROM_EDGE)
		expect(anchor.tailFromStart).toBeLessThanOrEqual(
			anchor.width - TAIL_MIN_FROM_EDGE
		)
	})
})

describe('fitPictureHeight', () => {
	it('keeps the full picture when there is room', () => {
		expect(fitPictureHeight(900, 300)).toBe(170)
	})

	it('shrinks the picture on a short window', () => {
		expect(fitPictureHeight(420, 300)).toBe(120)
	})

	it('drops the picture when there is no room for a useful one', () => {
		expect(fitPictureHeight(330, 300)).toBe(0)
		expect(fitPictureHeight(100, 300)).toBe(0)
	})
})

describe('featuredPictureHeight', () => {
	it('keeps the full picture on a tall window', () => {
		expect(featuredPictureHeight(900, 90, true)).toBe(170)
	})

	it('leaves room for the card peeking behind', () => {
		expect(featuredPictureHeight(480, 90, true)).toBeLessThan(
			featuredPictureHeight(480, 90, false)
		)
	})
})

describe('promoPictureHeight', () => {
	it('keeps the full picture on a tall window', () => {
		expect(promoPictureHeight(900, 90, false)).toBe(170)
		expect(promoPictureHeight(900, 90, true)).toBe(170)
	})

	it('shrinks the picture of an open stack before the one of a lone card', () => {
		expect(promoPictureHeight(420, 90, true)).toBeLessThan(
			promoPictureHeight(420, 90, false)
		)
	})

	it('drops the picture on a very short window, so the stack still fits', () => {
		expect(promoPictureHeight(360, 90, true)).toBe(0)
	})

	it('keeps the tail inside a card narrower than the stack', () => {
		const anchor = bubbleAnchor({
			viewportWidth: 1366,
			mode: 'open',
			cardWidth: 352,
			frontWidth: 300,
			barStartX: 1000,
			logoCenterX: 1000 - 4000,
			handleCenterX: 683,
			anchorTopFromBottom: 64,
		})

		expect(anchor.tailFromStart).toBe(300 - TAIL_MIN_FROM_EDGE)
	})
})

describe('promoShift', () => {
	const FRONT_START = 1000

	it('keeps the promo start-aligned with the front card when the bar is open', () => {
		expect(
			promoShift({
				viewportWidth: 1366,
				frontStartEdge: FRONT_START,
				frontWidth: 300,
				promoWidth: 352,
				mode: 'open',
			})
		).toBe(0)
	})

	it('grows the promo equally on both sides of the gift when the bar is closed', () => {
		expect(
			promoShift({
				viewportWidth: 1366,
				frontStartEdge: 833,
				frontWidth: 300,
				promoWidth: 352,
				mode: 'closed',
			})
		).toBe(26)
	})

	it('never moves the front card, whatever the mode', () => {
		for (const mode of ['open', 'closed'] as const) {
			const shift = promoShift({
				viewportWidth: 1366,
				frontStartEdge: 833,
				frontWidth: 300,
				promoWidth: 352,
				mode,
			})
			const promoStart = 833 + shift
			const promoEnd = promoStart - 352

			expect(promoEnd).toBeGreaterThanOrEqual(BUBBLE_EDGE_MARGIN)
			expect(promoStart).toBeLessThanOrEqual(1366 - BUBBLE_EDGE_MARGIN)
		}
	})

	it('pushes the promo back inside the window at the far edge', () => {
		const shift = promoShift({
			viewportWidth: 500,
			frontStartEdge: 330,
			frontWidth: 300,
			promoWidth: 352,
			mode: 'open',
		})

		expect(330 + shift - 352).toBeGreaterThanOrEqual(BUBBLE_EDGE_MARGIN)
	})

	it('pushes the promo back inside the window at the start edge', () => {
		const shift = promoShift({
			viewportWidth: 500,
			frontStartEdge: 492,
			frontWidth: 300,
			promoWidth: 352,
			mode: 'closed',
		})

		expect(492 + shift).toBeLessThanOrEqual(500 - BUBBLE_EDGE_MARGIN)
	})
})
