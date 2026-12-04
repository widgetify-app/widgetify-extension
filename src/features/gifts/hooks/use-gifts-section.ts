import { useState } from 'react'
import { showToast } from '@/common/toast'
import { callEvent } from '@/common/utils/call-event'
import { nowMs } from '@/common/utils/trusted-time'
import { useAuth } from '@/context/auth.context'
import { useGeneralSetting } from '@/context/general-setting.context'
import { useGetGifts } from '@/services/gifts/gifts.hook'
import type {
	GiftClaimResult,
	GiftClaimStatus,
	GiftInboxItem,
} from '@/services/gifts/gifts.interface'
import { describeClaims } from '../utils/claim-outcome'
import { inboxPhase } from '../utils/inbox-phase'
import { withSnapshots } from '../utils/gift-tabs'
import { buildSection } from '../utils/section-model'
import { useGiftClaims } from './use-gift-claims'

export function useGiftsSection() {
	const { isAuthenticated, user } = useAuth()
	const { selected_timezone: timezone } = useGeneralSetting()
	const { data, isError, refetch } = useGetGifts({
		enabled: isAuthenticated,
	})
	const claims = useGiftClaims('settings')
	const [outcomes, setOutcomes] = useState<Record<string, GiftClaimStatus>>({})

	const [snapshots, setSnapshots] = useState<Record<string, GiftInboxItem>>({})
	const liveItems = data?.items ?? []
	const items = withSnapshots(liveItems, snapshots)
	const phase = inboxPhase(data !== undefined, isError)
	const permanentPro = user?.isVip === true && !user.vipExpiresAt
	const model = buildSection(
		items,
		outcomes,
		new Date(nowMs()),
		timezone.value,
		permanentPro
	)

	const status = !isAuthenticated
		? 'hidden'
		: phase === 'loading'
			? 'loading'
			: phase === 'failed'
				? 'error'
				: items.length === 0
					? 'hidden'
					: 'ready'

	const record = (results: GiftClaimResult[]) => {
		setOutcomes((current) => ({
			...current,
			...Object.fromEntries(
				results.map((entry) => [entry.programId, entry.status])
			),
		}))

		for (const toast of describeClaims(results, items, permanentPro)) {
			showToast(toast.message, toast.tone)
		}
	}

	const remember = (ids: string[]) =>
		setSnapshots((current) => ({
			...current,
			...Object.fromEntries(
				liveItems
					.filter((item) => ids.includes(item.programId))
					.map((item) => [item.programId, item])
			),
		}))

	const claim = async (programId: string) => {
		remember([programId])

		const result = await claims.claim(programId)

		if (result) record([result])
	}

	const claimAll = async () => {
		const ids = model.cards
			.filter((card) => card.state !== 'refused')
			.map((card) => card.programId)
		remember(ids)

		const results = await claims.claimAll(ids)

		if (results) record(results)
	}

	return {
		status,
		model,
		pendingId: claims.pendingId,
		batchPending: claims.batchPending,
		busy: claims.busy,
		claim,
		claimAll,
		retry: () => refetch(),
		open: (programId: string) => callEvent('openGifts', { programId }),
	}
}
