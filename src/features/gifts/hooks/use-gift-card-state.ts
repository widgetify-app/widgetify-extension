import { useSyncExternalStore } from 'react'
import { nowMs } from '@/common/utils/trusted-time'
import { useAuth } from '@/context/auth.context'
import { useModalOpen } from '@/hooks/use-modal-open'
import { useGetGifts } from '@/services/gifts/gifts.hook'
import { shouldShowGiftCard, visibleCardGifts } from '../utils/gift-card-rule'
import {
	dismissGiftsInStore,
	getGiftCardState,
	subscribeGiftCard,
} from '../utils/gift-card-store'
import { inboxPhase } from '../utils/inbox-phase'

export function useGiftCardState() {
	const { isAuthenticated, user } = useAuth()
	const { data, isError } = useGetGifts({ enabled: isAuthenticated })
	const { dismissals } = useSyncExternalStore(subscribeGiftCard, getGiftCardState)
	const modalOpen = useModalOpen()
	const phase = inboxPhase(data !== undefined, isError)

	const items = data?.items ?? []
	const visible = data && dismissals ? visibleCardGifts(items, dismissals, nowMs()) : []

	const showing = shouldShowGiftCard({
		signedIn: isAuthenticated,
		inboxLoaded: phase === 'ready',
		inboxFailed: phase === 'failed',
		dismissalsLoaded: dismissals !== null,
		modalOpen,
		visibleCount: visible.length,
	})

	return {
		showing,
		pending: isAuthenticated && (phase === 'loading' || dismissals === null),
		visible,
		items,
		dismissals: dismissals ?? {},
		dismiss: dismissGiftsInStore,
		permanentPro: user?.isVip === true && !user.vipExpiresAt,
	}
}
