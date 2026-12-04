import { t } from '@/common/i18n'
import type { GiftGrant, GiftInboxItem } from '@/services/gifts/gifts.interface'

export interface RewardParts {
	coins: number
	proDays: number
}

const numbers = new Intl.NumberFormat('fa-IR')

export function formatCount(count: number): string {
	return numbers.format(count)
}

export function rewardParts(
	gift: Pick<GiftInboxItem, 'coins' | 'proDays'>,
	permanentPro: boolean
): RewardParts {
	return { coins: gift.coins, proDays: permanentPro ? 0 : gift.proDays }
}

export function grantRewardParts(grant: GiftGrant): RewardParts {
	const proApplied = grant.vipEffect === 'SET' || grant.vipEffect === 'EXTENDED'

	return { coins: grant.coins, proDays: proApplied ? grant.proDays : 0 }
}

export function sumRewards(list: RewardParts[]): RewardParts {
	return list.reduce(
		(total, parts) => ({
			coins: total.coins + parts.coins,
			proDays: total.proDays + parts.proDays,
		}),
		{ coins: 0, proDays: 0 }
	)
}

export function rewardText(parts: RewardParts): string {
	const coins =
		parts.coins > 0
			? t('gifts.reward.coins', { count: formatCount(parts.coins) })
			: ''
	const pro =
		parts.proDays > 0
			? t('gifts.reward.pro', { count: formatCount(parts.proDays) })
			: ''

	if (coins && pro) return t('gifts.reward.both', { coins, pro })

	return coins || pro
}

export function cardCopy(
	shown: GiftInboxItem[],
	reminderIds: ReadonlySet<string>,
	permanentPro: boolean
): { title: string; hint: string } {
	const allReminders =
		shown.length > 0 && shown.every((gift) => reminderIds.has(gift.programId))
	const several = shown.length > 1

	const title = allReminders
		? t('gifts.card.titleReminder')
		: several
			? t('gifts.card.titleMany', { count: formatCount(shown.length) })
			: t('gifts.card.titleOne')

	const hint = several
		? t('gifts.card.hintMany')
		: rewardText(rewardParts(shown[0] ?? { coins: 0, proDays: 0 }, permanentPro))

	return { title, hint }
}
