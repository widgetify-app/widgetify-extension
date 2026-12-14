export const BUBBLE_EDGE_MARGIN = 8
export const BUBBLE_START_OVERHANG = 14
export const TAIL_HEIGHT = 16
export const TAIL_MIN_FROM_EDGE = 36
const PICTURE_MAX_HEIGHT = 170
export const BAR_OPEN_BOTTOM = 8
const STACK_GAP = 10
const GIFT_CARD_HEIGHT = 92
const PROMO_BASE_HEIGHT = 132
const FEATURED_BASE_HEIGHT = 230
export const PEEK_HEIGHT = 38

const TAIL_GAP = 6
const PICTURE_MIN_HEIGHT = 64

interface AnchorInput {
	viewportWidth: number
	mode: 'open' | 'closed'
	cardWidth: number
	barStartX: number
	logoCenterX: number
	handleCenterX: number
	anchorTopFromBottom: number
	frontWidth?: number
}

interface BubbleAnchor {
	width: number
	right: number
	bottom: number
	tailFromStart: number
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), Math.max(min, max))
}

export function bubbleWidth(cardWidth: number, viewportWidth: number): number {
	return Math.min(cardWidth, viewportWidth - 2 * BUBBLE_EDGE_MARGIN)
}

export function bubbleAnchor(input: AnchorInput): BubbleAnchor {
	const width = bubbleWidth(input.cardWidth, input.viewportWidth)
	const wantedStart =
		input.mode === 'open'
			? input.barStartX + BUBBLE_START_OVERHANG
			: input.handleCenterX + width / 2
	const tailCard = Math.min(input.frontWidth ?? width, width)
	const tailCenter = input.mode === 'open' ? input.logoCenterX : input.handleCenterX
	const startEdge = clamp(
		wantedStart,
		BUBBLE_EDGE_MARGIN + width,
		input.viewportWidth - BUBBLE_EDGE_MARGIN
	)

	return {
		width,
		right: input.viewportWidth - startEdge,
		bottom: input.anchorTopFromBottom + TAIL_GAP + TAIL_HEIGHT,
		tailFromStart: clamp(
			startEdge - tailCenter,
			TAIL_MIN_FROM_EDGE,
			tailCard - TAIL_MIN_FROM_EDGE
		),
	}
}

export function fitPictureHeight(availableHeight: number, otherHeight: number): number {
	const room = Math.min(availableHeight - otherHeight, PICTURE_MAX_HEIGHT)

	return room < PICTURE_MIN_HEIGHT ? 0 : room
}

export function promoPictureHeight(
	viewportHeight: number,
	bottom: number,
	expandedOverGift: boolean
): number {
	const available = viewportHeight - bottom - BUBBLE_EDGE_MARGIN
	const other =
		PROMO_BASE_HEIGHT + (expandedOverGift ? STACK_GAP + GIFT_CARD_HEIGHT : 0)

	return fitPictureHeight(available, other)
}

export function featuredPictureHeight(
	viewportHeight: number,
	bottom: number,
	peeking: boolean
): number {
	const available = viewportHeight - bottom - BUBBLE_EDGE_MARGIN

	return fitPictureHeight(available, FEATURED_BASE_HEIGHT + (peeking ? PEEK_HEIGHT : 0))
}

export function promoShift(input: {
	viewportWidth: number
	frontStartEdge: number
	frontWidth: number
	promoWidth: number
	mode: 'open' | 'closed'
}): number {
	const wantedStart =
		input.mode === 'open'
			? input.frontStartEdge
			: input.frontStartEdge - input.frontWidth / 2 + input.promoWidth / 2
	const start = clamp(
		wantedStart,
		BUBBLE_EDGE_MARGIN + input.promoWidth,
		input.viewportWidth - BUBBLE_EDGE_MARGIN
	)

	return start - input.frontStartEdge
}
