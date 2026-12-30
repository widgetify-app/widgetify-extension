import { useEffect, useState } from 'react'
import { getFromStorage } from '@/common/storage'
import { listenEvent } from '@/common/utils/call-event'
import { useAuth } from '@/context/auth.context'
import { useGetUserInventory } from '@/services/market/get-user-inventory.hook'
import { APPEARANCE_INVENTORY_TYPES } from '../constants'
import { findCustomBrowserTitle } from '../utils/custom-title'

interface StoredBrowserTitle {
	id: string
	template: string
	isCustom?: boolean
}

interface OwnedCustomTitle {
	id: string
	value: string
}

export function useCustomBrowserTitle() {
	const { isAuthenticated } = useAuth()
	const { data: inventory, isLoading } = useGetUserInventory(isAuthenticated, {
		type: APPEARANCE_INVENTORY_TYPES,
	})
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

	const inventoryItem = findCustomBrowserTitle(inventory)
	const localCustom = current?.isCustom
		? { id: current.id, value: current.template }
		: undefined
	const owned: OwnedCustomTitle | undefined = inventoryItem
		? { id: inventoryItem.id, value: inventoryItem.value }
		: localCustom
	const active = Boolean(
		current &&
			owned &&
			(current.id === owned.id ||
				(current.isCustom && current.template === owned.value))
	)

	return {
		current,
		owned,
		active,
		isLoading: isAuthenticated && isLoading,
	}
}
