import {
	type QueryClient,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query'
import { getFromStorage, removeFromStorage, setToStorage } from '@/common/storage'
import { isFresh } from '@/common/utils/is-fresh'
import { nowMs } from '@/common/utils/trusted-time'
import { whenIdle } from '@/common/utils/when-idle'
import { getMainClient, QUICK_REQUEST } from '@/services/api'
import { userKeys } from '@/services/user/user.keys'
import { createGiftsCopyStore } from './gifts-copy'
import {
	applyClaimResults,
	chunkIds,
	claimFailureFromHttp,
	markFeaturedSeen,
	needsInboxRefresh,
	normalizeClaimAll,
	normalizeInbox,
	normalizeSingleClaim,
	withoutFeatured,
} from './gifts-map'
import type { FeaturedEventType, GiftClaimResult, GiftInbox } from './gifts.interface'
import { giftsKeys } from './gifts.keys'

const GIFTS_COPY_MS = 10 * 60 * 1000

const giftsCopyStore = createGiftsCopyStore({
	get: () => getFromStorage('giftsCopy'),
	set: (entry) => setToStorage('giftsCopy', entry),
	remove: () => removeFromStorage('giftsCopy'),
	markSeen: markFeaturedSeen,
})

interface HttpFailure {
	response?: { status?: number }
}

function httpStatus(error: unknown): number | undefined {
	return (error as HttpFailure | null)?.response?.status
}

async function fetchGifts({ signal }: { signal: AbortSignal }): Promise<GiftInbox> {
	const saved = await giftsCopyStore.read()

	if (saved && isFresh(saved.at, nowMs(), GIFTS_COPY_MS)) {
		return { ...normalizeInbox(saved.value), fetchedAt: saved.at }
	}

	await whenIdle()

	try {
		const response = await getMainClient().get('/v2/gifts', {
			...QUICK_REQUEST,
			signal,
		})
		const raw = response.data?.data ?? null
		const at = nowMs()

		await giftsCopyStore.write({ value: raw, at })

		return { ...normalizeInbox(raw), fetchedAt: at }
	} catch (error) {
		if (httpStatus(error) === 404) return normalizeInbox(null)

		throw error
	}
}

export function useGetGifts({ enabled }: { enabled: boolean }) {
	return useQuery({
		queryKey: giftsKeys.inbox,
		queryFn: fetchGifts,
		enabled,
		staleTime: 60 * 1000,
		retry: false,
		refetchOnWindowFocus: false,
	})
}

async function claimGift(programId: string): Promise<GiftClaimResult> {
	const client = getMainClient()

	try {
		const response = await client.post(
			`/v2/gifts/programs/${encodeURIComponent(programId)}/claim`
		)
		return normalizeSingleClaim(response.data?.data, programId)
	} catch (error) {
		return { programId, status: claimFailureFromHttp(httpStatus(error)), grant: null }
	}
}

async function claimAllGifts(programIds: string[]): Promise<GiftClaimResult[]> {
	const client = getMainClient()
	const results: GiftClaimResult[] = []

	for (const chunk of chunkIds(programIds)) {
		try {
			const response = await client.post('/v2/gifts/claim-all', { items: chunk })

			results.push(...normalizeClaimAll(response.data?.data, chunk))
		} catch {
			results.push(
				...chunk.map(
					(programId): GiftClaimResult => ({
						programId,
						status: 'RETRY_LATER',
						grant: null,
					})
				)
			)
		}
	}

	return results
}

export async function sendFeaturedEvent(programId: string, type: FeaturedEventType) {
	await getMainClient().post(
		`/v2/gifts/programs/${encodeURIComponent(programId)}/events`,
		{ type }
	)
}

export async function rememberFeaturedSeen(programId: string) {
	await giftsCopyStore.markSeen(programId)
}

export function useDropFeatured() {
	const queryClient = useQueryClient()

	return (programId: string) => {
		queryClient.setQueryData<GiftInbox>(giftsKeys.inbox, (inbox) =>
			inbox ? withoutFeatured(inbox, programId) : inbox
		)
		giftsCopyStore.clear()
	}
}

export async function refreshGifts(queryClient: QueryClient) {
	await giftsCopyStore.clear()
	await queryClient.invalidateQueries({ queryKey: giftsKeys.inbox })
}

function refreshAfterClaims(queryClient: QueryClient, results: GiftClaimResult[]) {
	const refetchInbox = needsInboxRefresh(
		queryClient.getQueryData<GiftInbox>(giftsKeys.inbox),
		results
	)

	queryClient.setQueryData<GiftInbox>(giftsKeys.inbox, (inbox) =>
		inbox ? applyClaimResults(inbox, results) : inbox
	)

	if (
		results.some(
			(entry) => entry.status === 'CLAIMED' || entry.status === 'ALREADY_CLAIMED'
		)
	) {
		queryClient.invalidateQueries({ queryKey: userKeys.profile })
	}

	if (refetchInbox) {
		refreshGifts(queryClient)
		return
	}

	giftsCopyStore.clear()
}

export function useClaimGift() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationKey: giftsKeys.claim,
		mutationFn: claimGift,
		retry: false,
		onSuccess: (result) => refreshAfterClaims(queryClient, [result]),
	})
}

export function useClaimAllGifts() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationKey: giftsKeys.claimAll,
		mutationFn: claimAllGifts,
		retry: false,
		onSuccess: (results) => refreshAfterClaims(queryClient, results),
	})
}
