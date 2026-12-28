import { useEffect, useState } from 'react'
import type { FeaturedItem } from '@/services/gifts/gifts.interface'
import { useTabVisible } from '../hooks/use-tab-visible'
import {
	featuredGiftLine,
	type FeaturedOutcome,
	VIEW_DELAY_MS,
} from '../utils/featured-rule'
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

	const [seenBefore] = useState(ad.seenBefore)

	useEffect(() => {
		if (!visible) return

		const timer = setTimeout(() => onSeen(ad.programId), VIEW_DELAY_MS)

		return () => clearTimeout(timer)
	}, [visible, ad.programId, onSeen])

	return (
		<FeaturedCard
			brand={ad.brand}
			coins={ad.gift?.coins ?? 0}
			line={featuredGiftLine(ad.gift, outcome, seenBefore)}
			seenBefore={seenBefore}
			{...actions}
		/>
	)
}
