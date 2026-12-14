import { type ReactNode, useCallback, useRef } from 'react'
import Analytics from '@/analytics'
import { callEvent } from '@/common/utils/call-event'
import { nowMs } from '@/common/utils/trusted-time'
import { GiftView } from '../components/gift-view'
import { isReminder } from '../utils/gift-card-rule'
import { cardCopy } from '../utils/reward-text'
import { useGiftCardState } from './use-gift-card-state'

interface GiftBubble {
	title: string
	render: () => ReactNode
}

export function useGiftBubble(): GiftBubble | null {
	const card = useGiftCardState()
	const announced = useRef(false)

	const announce = useCallback(() => {
		if (announced.current) return

		announced.current = true
		Analytics.event('gifts_card_shown', { count: card.visible.length })
	}, [card.visible.length])

	if (!card.showing) return null

	const { dismiss, items, visible } = card
	const now = nowMs()
	const reminders = new Set(
		visible
			.filter((item) => isReminder(item, card.dismissals, now))
			.map((item) => item.programId)
	)
	const copy = cardCopy(visible, reminders, card.permanentPro)

	const render = () => (
		<GiftView
			onSeen={announce}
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

	return { title: copy.title, render }
}
