import { useCallback, useRef, useState } from 'react'
import Analytics from '@/analytics'
import { playNativeToastSound } from '@/common/toast'
import { useClaimAllGifts, useClaimGift } from '@/services/gifts/gifts.hook'
import type { GiftClaimResult } from '@/services/gifts/gifts.interface'
import type { GiftSource } from '../types'

function isClaimed(result: GiftClaimResult): boolean {
	return result.status === 'CLAIMED' || result.status === 'ALREADY_CLAIMED'
}

function celebrate() {
	playNativeToastSound('success')
}

function retryLater(programId: string): GiftClaimResult {
	return { programId, status: 'RETRY_LATER', grant: null }
}

export function useGiftClaims(source: GiftSource) {
	const { mutateAsync: sendClaim } = useClaimGift()
	const { mutateAsync: sendClaimAll } = useClaimAllGifts()
	const [pendingId, setPendingId] = useState<string | null>(null)
	const [batchPending, setBatchPending] = useState(false)
	const locked = useRef(false)

	const claim = useCallback(
		async (programId: string): Promise<GiftClaimResult | null> => {
			if (locked.current) return null

			locked.current = true
			setPendingId(programId)

			try {
				const result = await sendClaim(programId).catch(() =>
					retryLater(programId)
				)

				if (isClaimed(result)) {
					celebrate()
					Analytics.event('gifts_claimed', { source })
				} else {
					Analytics.event('gifts_claim_failed', {
						source,
						reason: result.status,
					})
				}

				return result
			} finally {
				locked.current = false
				setPendingId(null)
			}
		},
		[sendClaim, source]
	)

	const claimAll = useCallback(
		async (programIds: string[]): Promise<GiftClaimResult[] | null> => {
			if (locked.current || programIds.length === 0) return null

			locked.current = true
			setBatchPending(true)

			try {
				const results = await sendClaimAll(programIds).catch(() =>
					programIds.map(retryLater)
				)

				if (results.some(isClaimed)) celebrate()

				Analytics.event('gifts_claim_all', {
					source,
					total: results.length,
					claimed: results.filter((entry) => entry.status === 'CLAIMED').length,
				})

				return results
			} finally {
				locked.current = false
				setBatchPending(false)
			}
		},
		[sendClaimAll, source]
	)

	return {
		pendingId,
		batchPending,
		busy: pendingId !== null || batchPending,
		claim,
		claimAll,
	}
}
