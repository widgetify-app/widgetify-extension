import { useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { listenEvent } from '@/common/utils/call-event'
import { useAuth } from '@/context/auth.context'
import { GiftModal } from './components/gift-modal'
import { useGiftCardState } from './hooks/use-gift-card-state'
import { useGiftDayRefresh } from './hooks/use-gift-day-refresh'

export { useFeaturedBubble } from './hooks/use-featured-bubble'
export { useGiftBubble } from './hooks/use-gift-bubble'
export { useGiftCardState } from './hooks/use-gift-card-state'
export { useGiftsSection } from './hooks/use-gifts-section'
export { formatCount } from './utils/reward-text'
export type { SectionCard } from './utils/section-model'

export function GiftsHost() {
	const { isAuthenticated } = useAuth()
	const { dismiss, items } = useGiftCardState()
	const [open, setOpen] = useState(false)
	const [focusProgramId, setFocusProgramId] = useState<string | undefined>()

	useGiftDayRefresh()

	useEffect(() => {
		if (!isAuthenticated) return

		return listenEvent('openGifts', (detail) => {
			setFocusProgramId(detail?.programId)
			setOpen(true)
			Analytics.event('gifts_modal_opened', {
				source: detail?.source ?? 'settings',
			})
		})
	}, [isAuthenticated])

	useEffect(() => {
		if (!isAuthenticated) setOpen(false)
	}, [isAuthenticated])

	if (!isAuthenticated) return null

	const closeModal = () => {
		setOpen(false)
		dismiss(
			items
				.filter((item) => item.status === 'AVAILABLE')
				.map((item) => item.programId),
			items
		)
	}

	return (
		<GiftModal isOpen={open} onClose={closeModal} focusProgramId={focusProgramId} />
	)
}
