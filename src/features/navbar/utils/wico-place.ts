export const WICO_WIDTH = 42
export const WICO_HEIGHT = 54
export const WICO_ART_SIZE = 66
export const WICO_ART_SPILL = (WICO_ART_SIZE - WICO_WIDTH) / 2

const LOGO_OFFSET = 31
const CARD_GAP = 4
const BAR_END_MARGIN = 16
const SCREEN_MARGIN = 8
const NOTE_MAX_WIDTH = 240

interface WicoPlaceInput {
	viewportWidth: number
	barStartX: number
	logoCenterX: number
	card: { right: number; width: number } | null
}

export function wicoRight(input: WicoPlaceInput): number | null {
	const right = input.card
		? input.card.right + input.card.width + CARD_GAP + WICO_ART_SPILL
		: input.viewportWidth - input.logoCenterX + LOGO_OFFSET
	const farthest = input.barStartX - BAR_END_MARGIN - WICO_WIDTH

	return right <= farthest ? right : null
}

export interface NoteSpot {
	viewportWidth: number
	wicoRight: number
	besideCard: boolean
}

function nearestRight({ wicoRight, besideCard }: NoteSpot): number {
	return besideCard ? wicoRight - WICO_ART_SPILL : SCREEN_MARGIN
}

export function noteMaxWidth(spot: NoteSpot): number {
	return Math.min(
		NOTE_MAX_WIDTH,
		spot.viewportWidth - nearestRight(spot) - SCREEN_MARGIN
	)
}

export function notePlace(
	spot: NoteSpot,
	width: number
): { right: number; tailFromRight: number } {
	const headCenter = spot.wicoRight + WICO_WIDTH / 2
	const right = Math.max(nearestRight(spot), Math.round(headCenter - width / 2))

	return { right, tailFromRight: headCenter - right }
}

interface WicoSpot {
	viewportWidth: number
	viewportHeight: number
	right: number
	bottom: number
}

export function coversWico(
	widget: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>,
	spot: WicoSpot
): boolean {
	const end = spot.viewportWidth - spot.right
	const floor = spot.viewportHeight - spot.bottom

	return (
		widget.left < end &&
		widget.right > end - WICO_WIDTH &&
		widget.top < floor &&
		widget.bottom > floor - WICO_HEIGHT
	)
}
