import { type ReactNode, useCallback, useRef, useState } from 'react'
import Analytics from '@/analytics'
import { playNativeToastSound } from '@/common/toast'
import { useAuth } from '@/context/auth.context'
import { useModalOpen } from '@/hooks/use-modal-open'
import { useSignInPause } from '@/hooks/use-sign-in-pause'
import {
	rememberFeaturedSeen,
	sendFeaturedEvent,
	useClaimGift,
	useDropFeatured,
	useGetGifts,
} from '@/services/gifts/gifts.hook'
import { useGetUserProfile } from '@/services/user/user-service.hook'
import { FeaturedView } from '../components/featured-view'
import { isNewClaim } from '../utils/claim-outcome'
import type { FeaturedOutcome } from '../utils/featured-rule'

const AFTER_SIGN_IN_MS = 15_000

interface FeaturedBubbleOptions {
	pictureHeight: number
}

interface FeaturedBubble {
	name: string
	render: (options: FeaturedBubbleOptions) => ReactNode
}

export function useFeaturedBubble(): FeaturedBubble | null {
	const { isAuthenticated, signIns } = useAuth()
	const { data } = useGetGifts({ enabled: isAuthenticated })
	const { data: profile, isFetching } = useGetUserProfile({ enabled: isAuthenticated })
	const modalOpen = useModalOpen()
	const settled = useSignInPause(signIns, AFTER_SIGN_IN_MS)
	const { mutateAsync: sendClaim } = useClaimGift()
	const drop = useDropFeatured()
	const views = useRef(new Map<string, Promise<boolean>>())
	const announced = useRef(new Set<string>())
	const claiming = useRef(false)
	const [closed, setClosed] = useState(false)
	const [outcomes, setOutcomes] = useState<Record<string, FeaturedOutcome>>({})

	const view = useCallback((programId: string) => {
		const known = views.current.get(programId)

		if (known) return known

		if (!announced.current.has(programId)) {
			announced.current.add(programId)
			Analytics.event('featured_card_shown')
		}

		const sent = sendFeaturedEvent(programId, 'viewed')
			.then(() => {
				rememberFeaturedSeen(programId).catch(() => undefined)
				return true
			})
			.catch(() => {
				views.current.delete(programId)
				return false
			})

		views.current.set(programId, sent)

		return sent
	}, [])

	const ad = data?.featured[0]

	if (!isAuthenticated || !settled || modalOpen || closed || !ad) return null

	const { programId } = ad

	const claim = async () => {
		if (claiming.current) return

		claiming.current = true
		setOutcomes((current) => ({ ...current, [programId]: 'PENDING' }))

		const viewed = await view(programId)

		if (!viewed) {
			Analytics.event('featured_claim_failed', { reason: 'RETRY_LATER' })
			setOutcomes((current) => ({ ...current, [programId]: 'RETRY_LATER' }))
			claiming.current = false
			return
		}

		const status = await sendClaim(programId)
			.then((result) => result.status)
			.catch(() => 'RETRY_LATER' as const)

		if (isNewClaim(status)) {
			playNativeToastSound('success')
			Analytics.event('featured_claimed')
		} else {
			views.current.delete(programId)
			Analytics.event('featured_claim_failed', { reason: status })
		}

		setOutcomes((current) => ({ ...current, [programId]: status }))
		claiming.current = false
	}

	const visit = () => {
		Analytics.event('featured_link_opened')
		view(programId)
			.then((viewed) =>
				viewed ? sendFeaturedEvent(programId, 'clicked') : undefined
			)
			.catch(() => undefined)
	}

	const close = () => {
		Analytics.event('featured_card_closed')
		setClosed(true)
		Promise.resolve(views.current.get(programId))
			.then(() => sendFeaturedEvent(programId, 'closed'))
			.catch(() => undefined)
			.finally(() => drop(programId))
	}

	const render = ({ pictureHeight }: FeaturedBubbleOptions) => (
		<FeaturedView
			key={programId}
			ad={ad}
			onSeen={view}
			pictureHeight={pictureHeight}
			outcome={outcomes[programId]}
			balance={isFetching ? undefined : profile?.coins}
			onClaim={claim}
			onVisit={visit}
			onClose={close}
		/>
	)

	return { name: ad.brand.name, render }
}
