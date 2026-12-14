import { type ComponentProps, useEffect } from 'react'
import { GiftCard } from './gift-card'

type GiftViewProps = ComponentProps<typeof GiftCard> & { onSeen: () => void }

export function GiftView({ onSeen, ...card }: GiftViewProps) {
	useEffect(onSeen, [onSeen])

	return <GiftCard {...card} />
}
