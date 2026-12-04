import { t } from '@/common/i18n'
import type {
	GiftClaimResult,
	GiftClaimStatus,
	GiftInboxItem,
} from '@/services/gifts/gifts.interface'
import {
	formatCount,
	grantRewardParts,
	type RewardParts,
	rewardParts,
	rewardText,
	sumRewards,
} from './reward-text'

type RefusalReason = 'LIMIT_REACHED' | 'ENDED' | 'NOT_AVAILABLE'

export type RowView =
	| { kind: 'claimable' }
	| { kind: 'retry' }
	| { kind: 'claimed'; justNow: boolean }
	| { kind: 'refused'; reason: RefusalReason }
	| { kind: 'unavailable'; reason: 'LIMIT_REACHED' | 'ENDED' }

export function isNewClaim(status: GiftClaimStatus): boolean {
	return status === 'CLAIMED'
}

function isRefusal(status: GiftClaimStatus | undefined): status is RefusalReason {
	return status === 'LIMIT_REACHED' || status === 'ENDED' || status === 'NOT_AVAILABLE'
}

export function rowViewOf(
	item: GiftInboxItem,
	outcome: GiftClaimStatus | undefined
): RowView {
	if (item.status === 'CLAIMED') {
		return {
			kind: 'claimed',
			justNow: outcome === 'CLAIMED' || outcome === 'ALREADY_CLAIMED',
		}
	}

	if (isRefusal(outcome)) return { kind: 'refused', reason: outcome }
	if (outcome === 'RETRY_LATER') return { kind: 'retry' }
	if (item.status === 'AVAILABLE') return { kind: 'claimable' }

	return {
		kind: 'unavailable',
		reason: item.status === 'EXPIRED' ? 'ENDED' : 'LIMIT_REACHED',
	}
}

export function refusalChipText(reason: RefusalReason, daily: boolean): string {
	if (reason === 'LIMIT_REACHED')
		return daily ? t('gifts.row.fullToday') : t('gifts.row.full')
	if (reason === 'ENDED') return t('gifts.row.ended')

	return t('gifts.row.gone')
}

export interface ClaimAllSummary {
	total: number
	count: number
	coins: number
	proDays: number
	retry: number
}

export function summarizeClaimAll(results: GiftClaimResult[]): ClaimAllSummary {
	const done = results.filter(
		(entry) => entry.status === 'CLAIMED' || entry.status === 'ALREADY_CLAIMED'
	)
	const fresh = results.filter((entry) => entry.status === 'CLAIMED' && entry.grant)
	const totals = sumRewards(
		fresh.map((entry) =>
			grantRewardParts(entry.grant as NonNullable<typeof entry.grant>)
		)
	)

	return {
		total: results.length,
		count: done.length,
		coins: totals.coins,
		proDays: totals.proDays,
		retry: results.filter((entry) => entry.status === 'RETRY_LATER').length,
	}
}

interface ClaimToast {
	tone: 'success' | 'info' | 'warning' | 'error'
	message: string
}

export function claimedRewardParts(
	entry: GiftClaimResult,
	items: GiftInboxItem[],
	permanentPro: boolean
): RewardParts {
	if (entry.grant) return grantRewardParts(entry.grant)

	const item = items.find((candidate) => candidate.programId === entry.programId)

	return item ? rewardParts(item, permanentPro) : { coins: 0, proDays: 0 }
}

export function describeClaims(
	results: GiftClaimResult[],
	items: GiftInboxItem[],
	permanentPro: boolean
): ClaimToast[] {
	const toasts: ClaimToast[] = []
	const claimed = results.filter((entry) => entry.status === 'CLAIMED')

	if (claimed.length > 0) {
		const reward = rewardText(
			sumRewards(
				claimed.map((entry) => claimedRewardParts(entry, items, permanentPro))
			)
		)

		toasts.push({
			tone: 'success',
			message:
				claimed.length === 1
					? t('gifts.toast.claimed', { reward })
					: t('gifts.toast.claimedMany', {
							count: formatCount(claimed.length),
							reward,
						}),
		})
	}

	if (results.some((entry) => entry.status === 'ALREADY_CLAIMED')) {
		toasts.push({ tone: 'info', message: t('gifts.toast.already') })
	}

	const refused = results.filter((entry) => isRefusal(entry.status))

	if (refused.length > 1) {
		toasts.push({
			tone: 'warning',
			message: t('gifts.toast.refusedMany', { count: formatCount(refused.length) }),
		})
	} else if (refused.length === 1) {
		const [entry] = refused
		const item = items.find((candidate) => candidate.programId === entry.programId)
		const title = item?.userTitle ?? ''

		if (entry.status === 'LIMIT_REACHED') {
			toasts.push({
				tone: 'warning',
				message:
					item?.repeat === 'DAILY'
						? t('gifts.toast.fullToday', { title })
						: t('gifts.toast.full', { title }),
			})
		} else if (entry.status === 'ENDED') {
			toasts.push({ tone: 'warning', message: t('gifts.toast.ended', { title }) })
		} else {
			toasts.push({ tone: 'warning', message: t('gifts.toast.gone', { title }) })
		}
	}

	if (results.some((entry) => entry.status === 'RETRY_LATER')) {
		toasts.push({ tone: 'error', message: t('gifts.toast.later') })
	}

	return toasts
}
