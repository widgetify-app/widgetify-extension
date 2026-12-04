import { type ReactNode, useEffect, useRef } from 'react'
import Analytics from '@/analytics'
import { callEvent } from '@/common/utils/call-event'
import { nowMs } from '@/common/utils/trusted-time'
import { GiftCard } from '../components/gift-card'
import { isReminder } from '../utils/gift-card-rule'
import { cardCopy } from '../utils/reward-text'
import { useGiftCardState } from './use-gift-card-state'

export function useGiftBubble(): ReactNode | null {
	const card = useGiftCardState()
	const announced = useRef(false)

	useEffect(() => {
		if (!card.showing || announced.current) return

		announced.current = true
		Analytics.event('gifts_card_shown', { count: card.visible.length })
	}, [card.showing, card.visible.length])

	if (!card.showing) return null

	const { dismiss, items, visible } = card
	const now = nowMs()
	const reminders = new Set(
		visible
			.filter((item) => isReminder(item, card.dismissals, now))
			.map((item) => item.programId)
	)
	const copy = cardCopy(visible, reminders, card.permanentPro)

	return (
		<GiftCard
			title={copy.title}
			hint={copy.hint}
			onOpen={() => callEvent('openGifts', { source: 'card' })}
			onClose={() => {
				Analytics.event('gifts_card_closed')
				dismiss(
					visible.map((item) => item.programId),
					items
				)
			}}
		/>
	)
}
