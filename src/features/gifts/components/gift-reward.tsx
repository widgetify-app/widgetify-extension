import { ConfigKey } from '@/common/constants/config-keys'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { Icon } from '@/icons'
import { formatCount, type RewardParts } from '../utils/reward-text'

interface GiftRewardProps {
	parts: RewardParts
	dim: boolean
}

export function GiftReward({ parts, dim }: GiftRewardProps) {
	return (
		<div
			className={cn(
				'flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 @[480px]:flex-col @[480px]:gap-x-0',
				dim && 'opacity-55'
			)}
		>
			{parts.coins > 0 && (
				<div className="flex items-center gap-1.5">
					<img
						src={ConfigKey.WIG_COIN_ICON}
						alt=""
						width={26}
						height={26}
						className="object-contain size-6.5 shrink-0"
					/>
					<span className="text-base font-extrabold text-fg-strong">
						{formatCount(parts.coins)}
					</span>
					<span className="text-xs font-semibold text-fg">
						{t('gifts.reward.coinsUnit')}
					</span>
				</div>
			)}
			{parts.proDays > 0 && (
				<div className="flex items-center gap-1.5 h-6.5">
					<Icon name="diamond" size={24} className="shrink-0 text-brand" />
					<span className="text-base font-extrabold text-fg-strong">
						{formatCount(parts.proDays)}
					</span>
					<span className="text-xs font-semibold text-fg">
						{t('gifts.reward.proUnit')}
					</span>
				</div>
			)}
		</div>
	)
}
