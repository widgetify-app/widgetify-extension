import { t } from '@/common/i18n'
import type { GiftClaimStatus, GiftInboxItem } from '@/services/gifts/gifts.interface'
import { GIFT_BOX } from '../constants'
import { refusalChipText, rowViewOf } from './claim-outcome'
import { isDailyLimit, scheduleText } from './row-meta'
import { formatCount, rewardParts } from './reward-text'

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

interface SectionModel {
	cards: SectionCard[]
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

export function buildSection(
	items: GiftInboxItem[],
	outcomes: Record<string, GiftClaimStatus>,
	timeZone: string,
	permanentPro: boolean
): SectionModel {
	const cards = items
		.filter((item) => isKept(item, outcomes[item.programId]))
		.map((item) => cardOf(item, outcomes[item.programId], timeZone, permanentPro))

	return {
		cards,
		claimableCount: cards.filter((card) => card.state !== 'refused').length,
	}
}
