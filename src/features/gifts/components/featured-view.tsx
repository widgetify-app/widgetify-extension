import { useEffect } from 'react'
import type { FeaturedItem } from '@/services/gifts/gifts.interface'
import { useTabVisible } from '../hooks/use-tab-visible'
import { featuredGiftLine, type FeaturedOutcome } from '../utils/featured-rule'
import { FeaturedCard } from './featured-card'

interface FeaturedViewProps {
	ad: FeaturedItem
	pictureHeight: number
	outcome: FeaturedOutcome
	balance?: number
	onSeen: (programId: string) => void
	onClaim: () => void
	onVisit: () => void
	onClose: () => void
}

export function FeaturedView({ ad, outcome, onSeen, ...actions }: FeaturedViewProps) {
	const visible = useTabVisible()

	useEffect(() => {
		if (visible) onSeen(ad.programId)
	}, [visible, ad.programId, onSeen])

	return (
		<FeaturedCard
			brand={ad.brand}
			coins={ad.gift?.coins ?? 0}
			line={featuredGiftLine(ad.gift, outcome)}
			{...actions}
		/>
	)
}
