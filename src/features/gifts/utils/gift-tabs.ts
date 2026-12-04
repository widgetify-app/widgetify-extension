import type { GiftInboxItem, GiftStatus } from '@/services/gifts/gifts.interface'

export type GiftTab = 'available' | 'claimed' | 'unavailable'

export const GIFT_TABS: readonly GiftTab[] = ['available', 'claimed', 'unavailable']

export function tabOf(status: GiftStatus): GiftTab {
	if (status === 'AVAILABLE') return 'available'
	if (status === 'CLAIMED') return 'claimed'

	return 'unavailable'
}

function claimedAt(item: GiftInboxItem): number {
	const time = item.grant ? Date.parse(item.grant.grantedAt) : Number.NaN

	return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY
}

function inTab(items: GiftInboxItem[], tab: GiftTab): GiftInboxItem[] {
	const group = items.filter((item) => tabOf(item.status) === tab)

	return tab === 'claimed' ? group.sort((a, b) => claimedAt(b) - claimedAt(a)) : group
}

export function groupGifts(items: GiftInboxItem[]): Record<GiftTab, GiftInboxItem[]> {
	return {
		available: inTab(items, 'available'),
		claimed: inTab(items, 'claimed'),
		unavailable: inTab(items, 'unavailable'),
	}
}

export function rowsForTab(
	tab: GiftTab,
	items: GiftInboxItem[],
	frozenIds: string[] | null,
	stickyIds: ReadonlySet<string>
): GiftInboxItem[] {
	const live = inTab(items, tab)

	if (!frozenIds) return live

	const byId = new Map(items.map((item) => [item.programId, item]))
	const kept: GiftInboxItem[] = []

	for (const id of frozenIds) {
		const item = byId.get(id)

		if (item && (tabOf(item.status) === tab || stickyIds.has(id))) kept.push(item)
	}

	const keptIds = new Set(kept.map((item) => item.programId))

	return [...kept, ...live.filter((item) => !keptIds.has(item.programId))]
}

export function nextTabIndex(key: string, index: number, count: number): number | null {
	if (key === 'ArrowLeft') return (index + 1) % count
	if (key === 'ArrowRight') return (index - 1 + count) % count
	if (key === 'Home') return 0
	if (key === 'End') return count - 1

	return null
}

export function withSnapshots(
	items: GiftInboxItem[],
	snapshots: Record<string, GiftInboxItem>
): GiftInboxItem[] {
	const present = new Set(items.map((item) => item.programId))

	return [
		...items,
		...Object.values(snapshots).filter((item) => !present.has(item.programId)),
	]
}

export function focusTab(
	items: GiftInboxItem[],
	programId: string | undefined
): GiftTab | undefined {
	const found = items.find((item) => item.programId === programId)

	return found ? tabOf(found.status) : undefined
}
