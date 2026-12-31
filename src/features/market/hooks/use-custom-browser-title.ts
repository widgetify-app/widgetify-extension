import { useEffect, useState } from 'react'
import { getFromStorage } from '@/common/storage'
import { listenEvent } from '@/common/utils/call-event'
import { useAuth } from '@/context/auth.context'
import { useGetUserInventory } from '@/services/market/get-user-inventory.hook'
import type { UserInventoryItem } from '@/services/market/market.interface'
import { APPEARANCE_INVENTORY_TYPES } from '../constants'
import { findCustomBrowserTitles } from '../utils/custom-title'
import { usePendingCustomTitleDeleteIds } from './use-delete-custom-title'

interface StoredBrowserTitle {
	id: string
	template: string
	isCustom?: boolean
}

export function useCustomBrowserTitle() {
	const { isAuthenticated } = useAuth()
	const { data: inventory, isLoading } = useGetUserInventory(isAuthenticated, {
		type: APPEARANCE_INVENTORY_TYPES,
	})
	const pendingDeleteIds = usePendingCustomTitleDeleteIds()
	const [current, setCurrent] = useState<StoredBrowserTitle | null>(null)

	useEffect(() => {
		let heard = false
		const stopListening = listenEvent(
			'browser_title_change',
			({ id, template, sync, isCustom }) => {
				if (!sync) return
				heard = true
				setCurrent({ id, template, isCustom })
			}
		)

		getFromStorage('browserTitle')
			.then((stored) => {
				if (heard || !stored) return
				setCurrent({
					id: stored.id,
					template: stored.template,
					isCustom: stored.isCustom,
				})
			})
			.catch(() => {})

		return stopListening
	}, [])

	const ownedTitles: UserInventoryItem[] = findCustomBrowserTitles(inventory).filter(
		(item) => !pendingDeleteIds.has(item.id)
	)

	return {
		current,
		ownedTitles,
		isLoading: isAuthenticated && isLoading,
	}
}
