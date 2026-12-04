export const GRACE_MS = 250

type CardName = 'gift' | 'promo'

export function stackLayout(
	gift: boolean,
	promo: boolean
): { front: CardName | null; behind: CardName | null } {
	if (gift) return { front: 'gift', behind: promo ? 'promo' : null }

	return { front: promo ? 'promo' : null, behind: null }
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
