import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getMainClient } from '@/services/api'
import {
	MarketItemType,
	type UserInventoryItem,
	type UserInventoryResponse,
} from '@/services/market/market.interface'
import { marketKeys } from '@/services/market/market.keys'
import { userKeys } from '@/services/user/user.keys'

interface PurchaseCustomBrowserTitleParams {
	title: string
	browserTitleId?: string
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
		mutationFn: async ({ title, browserTitleId }) => {
			const client = getMainClient()
			const { data } = await client.post<PurchaseCustomBrowserTitleResponse>(
				'/market/browser-title/custom',
				{ title, browserTitleId }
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
						const exists = titles.some((title) => title.id === item.id)
						return {
							...old,
							browser_titles: exists
								? titles.map((title) =>
										title.id === item.id
											? { ...title, ...item }
											: title
									)
								: [...titles, item],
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
