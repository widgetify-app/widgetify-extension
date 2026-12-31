import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getMainClient } from '@/services/api'
import { buildCustomTitlePurchasePayload } from '@/services/market/custom-browser-title'
import {
	MarketItemType,
	type UserInventoryItem,
	type UserInventoryResponse,
} from '@/services/market/market.interface'
import { marketKeys } from '@/services/market/market.keys'
import { userKeys } from '@/services/user/user.keys'

interface PurchaseCustomBrowserTitleParams {
	title: string
}

interface CustomBrowserTitle {
	id: string
	name?: string
	value: string
}

export interface PurchaseCustomBrowserTitleResponse {
	success: boolean
	message: string
	remainingCoins: number
	browserTitle: CustomBrowserTitle
}

export const usePurchaseCustomBrowserTitle = () => {
	const queryClient = useQueryClient()

	return useMutation<
		PurchaseCustomBrowserTitleResponse,
		Error,
		PurchaseCustomBrowserTitleParams
	>({
		mutationFn: async ({ title }) => {
			const client = getMainClient()
			const { data } = await client.post<PurchaseCustomBrowserTitleResponse>(
				'/market/browser-title/custom',
				buildCustomTitlePurchasePayload(title)
			)
			return data
		},
		onSuccess: (data) => {
			if (data.browserTitle) {
				queryClient.setQueriesData<UserInventoryResponse>(
					{ queryKey: marketKeys.inventoryAll },
					(old) => {
						if (!old) return old
						const item: UserInventoryItem = {
							id: data.browserTitle.id,
							type: MarketItemType.BROWSER_TITLE,
							name: data.browserTitle.name,
							value: data.browserTitle.value,
							meta: { custom: true },
						}
						const titles = old.browser_titles ?? []
						if (titles.some((title) => title.id === item.id)) {
							return old
						}
						return {
							...old,
							browser_titles: [...titles, item],
						}
					}
				)
			}
			queryClient.invalidateQueries({ queryKey: userKeys.profile })
			queryClient.invalidateQueries({ queryKey: marketKeys.inventoryAll })
			queryClient.invalidateQueries({ queryKey: marketKeys.itemsAll })
		},
	})
}
