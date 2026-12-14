export const GRACE_MS = 250

export type CardName = 'gift' | 'featured' | 'promo'

interface StackLayout {
	front: CardName | null
	behind: CardName | null
	press: 'open' | 'swap' | null
}

export function stackLayout({
	gift,
	featured,
	promo,
	picked,
}: Record<CardName, boolean> & { picked: CardName | null }): StackLayout {
	const shown = { featured, gift, promo }
	const cards = (['featured', 'gift', 'promo'] as const).filter((name) => shown[name])

	if (cards.length < 2) {
		return { front: cards[0] ?? null, behind: null, press: null }
	}

	if (!featured) return { front: 'gift', behind: 'promo', press: 'open' }

	const front = picked && shown[picked] ? picked : 'featured'
	const behind = cards[(cards.indexOf(front) + 1) % cards.length]

	return { front, behind, press: 'swap' }
}

type StackEvent =
	| 'hover-in'
	| 'hover-out'
	| 'focus-in'
	| 'focus-out'
	| 'press-peek'
	| 'press-chevron'
	| 'escape'

export function stackNext(
	expanded: boolean,
	event: StackEvent,
	hasBehind: boolean
): boolean {
	if (!hasBehind) return false

	if (event === 'hover-in' || event === 'focus-in') return true
	if (event === 'press-peek') return !expanded

	return false
}
