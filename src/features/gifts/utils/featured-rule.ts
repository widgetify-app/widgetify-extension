import type { FeaturedGift, GiftClaimStatus } from '@/services/gifts/gifts.interface'

export const CLOSE_WAIT_SECONDS = 5

export const VIEW_DELAY_MS = 1000

const READABLE_CONTRAST = 3

export type FeaturedOutcome = GiftClaimStatus | 'PENDING' | undefined

export type FeaturedGiftLine =
	| 'none'
	| 'offer'
	| 'pending'
	| 'later'
	| 'full'
	| 'added'
	| 'claimed'

export function nextSecond(left: number, visible: boolean): number {
	return visible && left > 0 ? left - 1 : left
}

export function closeWaitSeconds(seenBefore: boolean): number {
	return seenBefore ? 0 : CLOSE_WAIT_SECONDS
}

export function featuredGiftLine(
	gift: FeaturedGift | null,
	outcome: FeaturedOutcome,
	seenBefore: boolean
): FeaturedGiftLine {
	if (!gift) return 'none'

	if (outcome === 'CLAIMED') return 'added'
	if (gift.state === 'CLAIMED' || outcome === 'ALREADY_CLAIMED') return 'claimed'

	if (gift.state === 'ENDED') return seenBefore && !outcome ? 'none' : 'full'
	if (outcome === 'ENDED' || outcome === 'LIMIT_REACHED') return 'full'
	if (outcome === 'PENDING') return 'pending'
	if (outcome === 'RETRY_LATER' || outcome === 'NOT_AVAILABLE') return 'later'

	return 'offer'
}

function channel(hex: string): number {
	const value = Number.parseInt(hex, 16) / 255

	return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export function needsDarkText(color: string): boolean {
	const luminance =
		0.2126 * channel(color.slice(1, 3)) +
		0.7152 * channel(color.slice(3, 5)) +
		0.0722 * channel(color.slice(5, 7))

	return 1.05 / (luminance + 0.05) < READABLE_CONTRAST
}

export function closeRingValue(left: number): number {
	return (left / CLOSE_WAIT_SECONDS) * 100
}
