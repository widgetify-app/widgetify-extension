import {
	type QueryClient,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query'
import { getMainClient } from '@/services/api'
import { userKeys } from '@/services/user/user.keys'
import {
	applyClaimResults,
	chunkIds,
	claimFailureFromHttp,
	needsInboxRefresh,
	normalizeClaimAll,
	normalizeInbox,
	normalizeSingleClaim,
} from './gifts-map'
import type { GiftClaimResult, GiftInbox } from './gifts.interface'
import { giftsKeys } from './gifts.keys'

interface HttpFailure {
	response?: { status?: number }
}

function httpStatus(error: unknown): number | undefined {
	return (error as HttpFailure | null)?.response?.status
}

async function fetchGifts(): Promise<GiftInbox> {
	const client = getMainClient()

	try {
		const response = await client.get('/v2/gifts')

		return normalizeInbox(response.data?.data)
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
		retry: 1,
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
		queryClient.invalidateQueries({ queryKey: giftsKeys.inbox })
	}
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
