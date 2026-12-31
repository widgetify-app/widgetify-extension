import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { getFromStorage } from '@/common/storage'
import { removeToast, showActionToast, showToast } from '@/common/toast'
import { callEvent } from '@/common/utils/call-event'
import { translateError } from '@/common/utils/translate-error'
import { deleteCustomBrowserTitleRequest } from '@/services/market/delete-custom-browser-title.hook'
import {
	MarketItemType,
	type UserInventoryItem,
	type UserInventoryResponse,
} from '@/services/market/market.interface'
import { marketKeys } from '@/services/market/market.keys'
import { DEFAULT_BROWSER_TITLE } from '../constants'
import {
	CUSTOM_TAB_TITLE_UNDO_MS,
	createPendingDeleteController,
} from '../utils/custom-title-delete'

interface PreviousActiveTitle {
	id: string
	name: string
	template: string
	isCustom?: boolean
}

interface DeleteContext {
	queryClient: QueryClient
	previousActive: PreviousActiveTitle | null
	toastId?: string
}

function removeFromInventoryCache(queryClient: QueryClient, id: string) {
	queryClient.setQueriesData<UserInventoryResponse>(
		{ queryKey: marketKeys.inventoryAll },
		(old) => {
			if (!old) return old
			const titles = old.browser_titles ?? []
			if (!titles.some((title) => title.id === id)) return old
			return {
				...old,
				browser_titles: titles.filter((title) => title.id !== id),
			}
		}
	)
}

function restoreToInventoryCache(queryClient: QueryClient, item: UserInventoryItem) {
	queryClient.setQueriesData<UserInventoryResponse>(
		{ queryKey: marketKeys.inventoryAll },
		(old) => {
			if (!old) return old
			const titles = old.browser_titles ?? []
			if (titles.some((title) => title.id === item.id)) return old
			return {
				...old,
				browser_titles: [...titles, item],
			}
		}
	)
}

const pendingDeletes = createPendingDeleteController<UserInventoryItem, DeleteContext>({
	delayMs: CUSTOM_TAB_TITLE_UNDO_MS,
	getId: (item) => item.id,
	onOptimisticRemove: ({ item, context }) => {
		removeFromInventoryCache(context.queryClient, item.id)
		if (context.previousActive) {
			callEvent('browser_title_change', {
				id: DEFAULT_BROWSER_TITLE.id,
				name: DEFAULT_BROWSER_TITLE.name,
				template: DEFAULT_BROWSER_TITLE.value,
				sync: true,
				isCustom: false,
			})
		}
	},
	onRestore: ({ item, context }) => {
		restoreToInventoryCache(context.queryClient, item)
		if (context.previousActive) {
			callEvent('browser_title_change', {
				id: context.previousActive.id,
				name: context.previousActive.name,
				template: context.previousActive.template,
				sync: true,
				isCustom: context.previousActive.isCustom,
			})
		}
	},
	onCommit: async ({ id }) => {
		await deleteCustomBrowserTitleRequest(id)
	},
	onCommitSuccess: ({ context }) => {
		Analytics.event('custom_tab_title_deleted')
		context.queryClient.invalidateQueries({ queryKey: marketKeys.inventoryAll })
		context.queryClient.invalidateQueries({ queryKey: marketKeys.itemsAll })
	},
	onCommitError: ({ context }, error) => {
		Analytics.event('custom_tab_title_delete_failed')
		if (context.toastId) removeToast(context.toastId)
		showToast(
			(translateError(error) as string) ||
				t('setting.appearance.customTitleDeleteFailed'),
			'error'
		)
	},
	onUndo: () => {
		Analytics.event('custom_tab_title_delete_undone')
	},
})

export function useDeleteCustomTitle() {
	const queryClient = useQueryClient()

	return async (target: { id: string; value: string; name?: string }) => {
		const stored = await getFromStorage('browserTitle').catch(() => undefined)
		const wasActive = Boolean(
			stored &&
				(stored.id === target.id ||
					(stored.isCustom && stored.template === target.value))
		)

		const item: UserInventoryItem = {
			id: target.id,
			type: MarketItemType.BROWSER_TITLE,
			name: target.name || t('setting.appearance.customTitleLabel'),
			value: target.value,
			meta: { custom: true },
		}

		const context: DeleteContext = {
			queryClient,
			previousActive:
				wasActive && stored
					? {
							id: stored.id,
							name: stored.name,
							template: stored.template,
							isCustom: stored.isCustom,
						}
					: null,
		}

		const scheduled = pendingDeletes.schedule(item, context)
		if (!scheduled) return

		const toastId = showActionToast({
			title: t('setting.appearance.customTitleDeletedToast', { p0: item.value }),
			description: t('setting.appearance.customTitleUndoHint'),
			actionLabel: t('setting.appearance.customTitleUndo'),
			duration: CUSTOM_TAB_TITLE_UNDO_MS,
			position: 'bottom-center',
			onAction: () => {
				pendingDeletes.undo(item.id)
				if (context.toastId) removeToast(context.toastId)
			},
		})
		context.toastId = toastId
	}
}
