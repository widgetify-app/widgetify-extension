import { t } from '@/common/i18n'
import type { GiftClaimStatus, GiftInboxItem } from '@/services/gifts/gifts.interface'
import { GIFT_BOX } from '../constants'
import { refusalChipText, rowViewOf } from './claim-outcome'
import { formatGiftDay, isSameDay } from './gift-dates'
import { isDailyLimit, scheduleText } from './row-meta'
import { groupGifts } from './gift-tabs'
import { formatCount, grantRewardParts, rewardParts, rewardText } from './reward-text'

export interface SectionCard {
	programId: string
	title: string
	boxSrc: string
	sourceLabel: string | null
	coinsText: string | null
	proText: string | null
	dateText: string
	state: 'claimable' | 'retry' | 'refused'
	note: string | null
}

export interface EarlierRow {
	programId: string
	title: string
	box: 'open' | 'unavailable'
	boxSrc: string
	detail: string
	justClaimed: boolean
}

interface SectionModel {
	cards: SectionCard[]
	earlier: EarlierRow[]
	claimableCount: number
}

function isKept(item: GiftInboxItem, outcome: GiftClaimStatus | undefined): boolean {
	if (item.status === 'AVAILABLE') return true

	return (
		item.status !== 'CLAIMED' &&
		(outcome === 'LIMIT_REACHED' ||
			outcome === 'ENDED' ||
			outcome === 'NOT_AVAILABLE')
	)
}

function cardOf(
	item: GiftInboxItem,
	outcome: GiftClaimStatus | undefined,
	timeZone: string,
	permanentPro: boolean
): SectionCard {
	const parts = rewardParts(item, permanentPro)
	const view = rowViewOf(item, outcome)

	return {
		programId: item.programId,
		title: item.userTitle,
		boxSrc: view.kind === 'refused' ? GIFT_BOX.unavailable : GIFT_BOX.closed,
		sourceLabel: item.sourceLabel,
		coinsText:
			parts.coins > 0
				? t('gifts.reward.coins', { count: formatCount(parts.coins) })
				: null,
		proText:
			parts.proDays > 0
				? t('gifts.reward.pro', { count: formatCount(parts.proDays) })
				: null,
		dateText: scheduleText(item, false, timeZone) ?? '',
		state: view.kind === 'retry' || view.kind === 'refused' ? view.kind : 'claimable',
		note:
			view.kind === 'retry'
				? t('gifts.row.later')
				: view.kind === 'refused'
					? refusalChipText(view.reason, isDailyLimit(item, view))
					: null,
	}
}

function earlierOf(
	item: GiftInboxItem,
	outcome: GiftClaimStatus | undefined,
	now: Date,
	timeZone: string
): EarlierRow {
	const base = { programId: item.programId, title: item.userTitle }

	if (item.status === 'CLAIMED') {
		const grantedAt = item.grant ? new Date(item.grant.grantedAt) : null
		const valid = grantedAt && !Number.isNaN(grantedAt.getTime())
		const reward = rewardText(
			item.grant ? grantRewardParts(item.grant) : rewardParts(item, false)
		)
		const again = item.repeat === 'DAILY' && item.nextAt !== null
		const detail = !valid
			? reward
			: again
				? t('gifts.section.earlierClaimedTodayAgain', { reward })
				: isSameDay(grantedAt, now, timeZone)
					? t('gifts.section.earlierClaimedToday', { reward })
					: t('gifts.section.earlierClaimedOn', {
							date: formatGiftDay(grantedAt, timeZone),
							reward,
						})

		return {
			...base,
			box: 'open',
			boxSrc: GIFT_BOX.open,
			detail,
			justClaimed: outcome === 'CLAIMED' || outcome === 'ALREADY_CLAIMED',
		}
	}

	const endsAt = item.endsAt === null ? null : new Date(item.endsAt)
	const validEnd = endsAt !== null && !Number.isNaN(endsAt.getTime()) ? endsAt : null
	const dailyFull = item.repeat === 'DAILY' && item.nextAt !== null

	return {
		...base,
		box: 'unavailable',
		boxSrc: GIFT_BOX.unavailable,
		detail:
			item.status === 'EXPIRED' && validEnd
				? t('gifts.section.earlierEnded', {
						date: formatGiftDay(validEnd, timeZone),
					})
				: dailyFull
					? t('gifts.row.fullTodayAgain')
					: t('gifts.section.earlierFull'),
		justClaimed: false,
	}
}

export function buildSection(
	items: GiftInboxItem[],
	outcomes: Record<string, GiftClaimStatus>,
	now: Date,
	timeZone: string,
	permanentPro: boolean
): SectionModel {
	const kept = items.filter((item) => isKept(item, outcomes[item.programId]))
	const keptIds = new Set(kept.map((item) => item.programId))
	const groups = groupGifts(items.filter((item) => !keptIds.has(item.programId)))

	const cards = kept.map((item) =>
		cardOf(item, outcomes[item.programId], timeZone, permanentPro)
	)

	return {
		cards,
		earlier: [...groups.claimed, ...groups.unavailable].map((item) =>
			earlierOf(item, outcomes[item.programId], now, timeZone)
		),
		claimableCount: cards.filter((card) => card.state !== 'refused').length,
	}
}
