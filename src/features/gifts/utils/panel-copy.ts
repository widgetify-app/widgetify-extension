import { t } from '@/common/i18n'
import type { ClaimAllSummary } from './claim-outcome'
import { formatCount, type RewardParts, rewardText } from './reward-text'

export type PanelState =
	| { kind: 'idle'; available: number }
	| { kind: 'claimed'; reward: RewardParts; balance: number | undefined }
	| { kind: 'already' }
	| { kind: 'claimAll'; summary: ClaimAllSummary }

function idleTitle(available: number): string {
	if (available === 0) return t('gifts.panel.titleNone')
	if (available === 1) return t('gifts.card.titleOne')

	return t('gifts.card.titleMany', { count: formatCount(available) })
}

function claimAllTitle({ count, total }: ClaimAllSummary): string {
	if (count === 0) return t('gifts.panel.claimedNone')
	if (count === total) return t('gifts.panel.claimedAll', { total: formatCount(total) })

	return t('gifts.panel.claimedSome', {
		count: formatCount(count),
		total: formatCount(total),
	})
}

export function panelCopy(state: PanelState): { title: string; lines: string[] } {
	if (state.kind === 'idle') {
		return { title: idleTitle(state.available), lines: [t('gifts.modal.thanks')] }
	}

	if (state.kind === 'already') return { title: t('gifts.panel.already'), lines: [] }

	if (state.kind === 'claimAll') {
		const reward = rewardText({
			coins: state.summary.coins,
			proDays: state.summary.proDays,
		})

		return {
			title: claimAllTitle(state.summary),
			lines: reward ? [t('gifts.panel.addedMany', { reward })] : [],
		}
	}

	const reward = rewardText(state.reward)
	const lines = reward ? [t('gifts.panel.added', { reward })] : []

	if (state.balance !== undefined && state.reward.coins > 0) {
		lines.push(t('gifts.panel.balance', { count: formatCount(state.balance) }))
	}

	return { title: t('gifts.panel.claimed'), lines }
}
