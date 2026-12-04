import { t } from '@/common/i18n'
import type { GiftInboxItem } from '@/services/gifts/gifts.interface'
import type { RowView } from './claim-outcome'
import { formatGiftDay, isSameDay } from './gift-dates'

interface RowMeta {
	kind: 'claimed' | 'retry' | 'note' | 'date'
	text: string
}

function endDate(item: GiftInboxItem): Date | null {
	const ends = item.endsAt === null ? null : new Date(item.endsAt)

	return ends && !Number.isNaN(ends.getTime()) ? ends : null
}

export function scheduleText(
	item: GiftInboxItem,
	ended: boolean,
	timeZone: string
): string | null {
	const ends = endDate(item)

	if (item.repeat === 'DAILY') {
		return ends
			? t('gifts.row.dailyUntil', { date: formatGiftDay(ends, timeZone) })
			: t('gifts.row.daily')
	}

	if (!ends) return null

	return ended
		? t('gifts.row.untilPast', { date: formatGiftDay(ends, timeZone) })
		: t('gifts.row.until', { date: formatGiftDay(ends, timeZone) })
}

export function isDailyLimit(item: GiftInboxItem, view: RowView): boolean {
	if (item.repeat !== 'DAILY') return false

	if (view.kind === 'refused') return view.reason === 'LIMIT_REACHED'

	return (
		view.kind === 'unavailable' &&
		view.reason === 'LIMIT_REACHED' &&
		item.nextAt !== null
	)
}

function endedBefore(item: GiftInboxItem, view: RowView): boolean {
	if (view.kind === 'refused' || view.kind === 'unavailable')
		return view.reason === 'ENDED'

	return item.status === 'EXPIRED'
}

export function rowMeta(
	item: GiftInboxItem,
	view: RowView,
	permanentPro: boolean,
	timeZone: string,
	now: Date
): RowMeta | null {
	if (view.kind === 'claimed') {
		const grantedAt = item.grant ? new Date(item.grant.grantedAt) : null

		if (!grantedAt || Number.isNaN(grantedAt.getTime())) return null

		if (item.repeat === 'DAILY' && item.nextAt !== null) {
			return { kind: 'claimed', text: t('gifts.row.claimedTodayAgain') }
		}

		if (!isSameDay(grantedAt, now, timeZone)) {
			return {
				kind: 'claimed',
				text: t('gifts.row.claimedOn', {
					date: formatGiftDay(grantedAt, timeZone),
				}),
			}
		}

		return {
			kind: 'claimed',
			text:
				item.nextAt !== null
					? t('gifts.row.claimedTodayAgain')
					: t('gifts.row.claimedToday'),
		}
	}

	if (view.kind === 'retry') return { kind: 'retry', text: t('gifts.row.later') }

	if (isDailyLimit(item, view))
		return { kind: 'note', text: t('gifts.row.fullTodayAgain') }

	if (view.kind === 'claimable' && permanentPro && item.proDays > 0) {
		return { kind: 'note', text: t('gifts.row.permanentPro') }
	}

	const text = scheduleText(item, endedBefore(item, view), timeZone)

	return text ? { kind: 'date', text } : null
}
