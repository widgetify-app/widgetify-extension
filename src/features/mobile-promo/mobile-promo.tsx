import { type ReactNode, useEffect, useRef, useState } from 'react'
import Analytics from '@/analytics'
import { getFromStorage, setToStorage } from '@/common/storage'
import { useAuth } from '@/context/auth.context'
import { useGiftCardState } from '@/features/gifts/gifts'
import { useModalOpen } from '@/hooks/use-modal-open'
import { useGetUserProfile } from '@/services/user/user-service.hook'
import { MobilePromoCard } from './components/mobile-promo-card'
import { shouldShowMobilePromo } from './utils/show-rule'

interface MobilePromoBubbleOptions {
	pictureHeight: number
	onCollapse?: () => void
	cardId?: string
}

export function useMobilePromoBubble():
	| ((options: MobilePromoBubbleOptions) => ReactNode)
	| null {
	const { isAuthenticated } = useAuth()
	const { data: profile } = useGetUserProfile({ enabled: isAuthenticated })
	const [closedAt, setClosedAt] = useState<number | null | undefined>(undefined)
	const [open, setOpen] = useState(true)
	const modalOpen = useModalOpen()
	const gifts = useGiftCardState()
	const announced = useRef(false)

	useEffect(() => {
		getFromStorage('mobilePromoClosedAt').then((saved) => setClosedAt(saved ?? null))
	}, [])

	const show =
		open &&
		closedAt !== undefined &&
		shouldShowMobilePromo({
			released: profile?.mobilePromoReleased === true,
			signedIn: isAuthenticated,
			profileLoaded: profile !== undefined,
			linked: profile?.mobileV2?.linked === true,
			modalOpen,
			giftsPending: gifts.pending,
			closedAt: closedAt ?? undefined,
			now: Date.now(),
		})

	useEffect(() => {
		if (!show || announced.current) return

		announced.current = true
		Analytics.event('mobile_promo_shown')
	}, [show])

	if (!show) return null

	const close = () => {
		setToStorage('mobilePromoClosedAt', Date.now())
		Analytics.event('mobile_promo_closed')
		setOpen(false)
	}

	return ({ pictureHeight, onCollapse, cardId }) => (
		<MobilePromoCard
			onClose={close}
			pictureHeight={pictureHeight}
			onCollapse={onCollapse}
			id={cardId}
		/>
	)
}
