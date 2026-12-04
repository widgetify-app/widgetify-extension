import type { GiftInboxItem } from '@/services/gifts/gifts.interface'
import { tehranDayKey } from './tehran-day'

export const LAST_DAY_MS = 24 * 60 * 60 * 1000

export type GiftDismissals = Record<string, number>

interface DismissibleGift {
	programId: string
	endsAt: string | null
	repeat?: 'ONCE' | 'DAILY'
}

function dismissedAtOf(
	gift: DismissibleGift,
	dismissals: GiftDismissals,
	now: number
): number | null {
	const saved = dismissals[gift.programId]

	return typeof saved === 'number' && Number.isFinite(saved)
		? Math.min(saved, now)
		: null
}

function lastDay(
	gift: DismissibleGift,
	now: number
): { start: number; inside: boolean } | null {
	const ends = gift.endsAt === null ? Number.NaN : Date.parse(gift.endsAt)

	if (!Number.isFinite(ends)) return null

	const start = ends - LAST_DAY_MS

	return { start, inside: now >= start && now < ends }
}

export function isGiftHidden(
	gift: DismissibleGift,
	dismissals: GiftDismissals,
	now: number
): boolean {
	const dismissedAt = dismissedAtOf(gift, dismissals, now)

	if (dismissedAt === null) return false

	if (gift.repeat === 'DAILY') return tehranDayKey(dismissedAt) === tehranDayKey(now)

	const span = lastDay(gift, now)

	if (!span?.inside) return true

	return dismissedAt >= span.start
}

export function isReminder(
	gift: DismissibleGift,
	dismissals: GiftDismissals,
	now: number
): boolean {
	const dismissedAt = dismissedAtOf(gift, dismissals, now)

	return (
		gift.repeat !== 'DAILY' &&
		dismissedAt !== null &&
		!isGiftHidden(gift, dismissals, now)
	)
}

export function visibleCardGifts(
	items: GiftInboxItem[],
	dismissals: GiftDismissals,
	now: number
): GiftInboxItem[] {
	return items.filter(
		(item) => item.status === 'AVAILABLE' && !isGiftHidden(item, dismissals, now)
	)
}

export function dismissGifts(
	dismissals: GiftDismissals,
	programIds: string[],
	now: number,
	items: GiftInboxItem[]
): GiftDismissals {
	const present = new Set(items.map((item) => item.programId))
	const next: GiftDismissals = {}

	for (const [id, at] of Object.entries(dismissals)) {
		if (present.has(id)) next[id] = at
	}

	for (const id of programIds) {
		if (present.has(id)) next[id] = Math.max(now, dismissals[id] ?? 0)
	}

	return next
}

export function normalizeDismissals(raw: unknown): GiftDismissals {
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {}

	const clean: GiftDismissals = {}

	for (const [id, at] of Object.entries(raw)) {
		if (typeof at === 'number' && Number.isFinite(at) && at >= 0) clean[id] = at
	}

	return clean
}

interface GiftCardState {
	signedIn: boolean
	inboxLoaded: boolean
	inboxFailed: boolean
	dismissalsLoaded: boolean
	modalOpen: boolean
	visibleCount: number
}

export function shouldShowGiftCard(state: GiftCardState): boolean {
	if (!state.signedIn || !state.inboxLoaded || state.inboxFailed) return false
	if (!state.dismissalsLoaded || state.modalOpen) return false

	return state.visibleCount > 0
}
