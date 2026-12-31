import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { getFromStorage, removeFromStorage, setToStorage } from '@/common/storage'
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
	isNotFoundDeleteError,
	replayPendingDeletes,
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

let storageQueue: Promise<void> = Promise.resolve()
let cachedPendingIds: string[] = []
let hydrated = false
let hydrationPromise: Promise<string[]> | null = null
let replayPromise: Promise<void> | null = null
let unloadListenersAttached = false
const listeners = new Set<() => void>()

function emitPendingIdsChange() {
	for (const listener of listeners) {
		listener()
	}
}

function setCachedPendingIds(ids: string[]) {
	const unique = [...new Set(ids.filter(Boolean))]
	if (
		unique.length === cachedPendingIds.length &&
		unique.every((id, index) => id === cachedPendingIds[index])
	) {
		return
	}
	cachedPendingIds = unique
	emitPendingIdsChange()
}

function subscribePendingIds(listener: () => void) {
	listeners.add(listener)
	return () => {
		listeners.delete(listener)
	}
}

function getPendingIdsSnapshot(): string[] {
	return cachedPendingIds
}

function enqueueStorage(task: () => Promise<void>): Promise<void> {
	const next = storageQueue.then(task, task).catch(() => {})
	storageQueue = next
	return next
}

async function readStoredPendingIds(): Promise<string[]> {
	try {
		const stored = await getFromStorage('pendingCustomTitleDeletes')
		return Array.isArray(stored)
			? [...new Set(stored.filter((id): id is string => typeof id === 'string'))]
			: []
	} catch {
		return []
	}
}

function persistAddId(id: string): Promise<void> {
	setCachedPendingIds([...cachedPendingIds, id])
	return enqueueStorage(async () => {
		const current = await readStoredPendingIds()
		if (current.includes(id)) {
			setCachedPendingIds(current)
			return
		}
		const updated = [...current, id]
		await setToStorage('pendingCustomTitleDeletes', updated)
		setCachedPendingIds(updated)
	})
}

function persistRemoveId(id: string): Promise<void> {
	setCachedPendingIds(cachedPendingIds.filter((itemId) => itemId !== id))
	return enqueueStorage(async () => {
		const current = await readStoredPendingIds()
		if (!current.includes(id)) {
			setCachedPendingIds(current)
			return
		}
		const updated = current.filter((itemId) => itemId !== id)
		if (updated.length > 0) {
			await setToStorage('pendingCustomTitleDeletes', updated)
		} else {
			await removeFromStorage('pendingCustomTitleDeletes')
		}
		setCachedPendingIds(updated)
	})
}

async function loadPendingIds(): Promise<string[]> {
	await storageQueue
	const ids = await readStoredPendingIds()
	hydrated = true
	setCachedPendingIds(ids)
	return ids
}

function ensureHydrated(): Promise<string[]> {
	if (hydrated) return Promise.resolve(cachedPendingIds)
	if (!hydrationPromise) {
		hydrationPromise = loadPendingIds().finally(() => {
			hydrationPromise = null
		})
	}
	return hydrationPromise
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

function resetActiveTitleIfMatched(id: string) {
	void getFromStorage('browserTitle')
		.then((stored) => {
			if (!stored || stored.id !== id) return
			callEvent('browser_title_change', {
				id: DEFAULT_BROWSER_TITLE.id,
				name: DEFAULT_BROWSER_TITLE.name,
				template: DEFAULT_BROWSER_TITLE.value,
				sync: true,
				isCustom: false,
			})
		})
		.catch(() => {})
}

const pendingDeletes = createPendingDeleteController<UserInventoryItem, DeleteContext>({
	delayMs: CUSTOM_TAB_TITLE_UNDO_MS,
	getId: (item) => item.id,
	persistAdd: persistAddId,
	persistRemove: persistRemoveId,
	isAlreadyDeleted: isNotFoundDeleteError,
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
	onCommit: async ({ id }, meta) => {
		await deleteCustomBrowserTitleRequest(id, { keepalive: meta.keepalive })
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

function handleUnload() {
	pendingDeletes.flushPending()
}

function ensureUnloadListeners() {
	if (unloadListenersAttached || typeof window === 'undefined') return
	unloadListenersAttached = true
	window.addEventListener('pagehide', handleUnload)
	window.addEventListener('beforeunload', handleUnload)
}

function replayPendingCustomTitleDeletes(queryClient: QueryClient): Promise<void> {
	if (replayPromise) return replayPromise
	replayPromise = (async () => {
		const result = await replayPendingDeletes({
			loadIds: loadPendingIds,
			removeId: persistRemoveId,
			commit: async (id) => {
				await deleteCustomBrowserTitleRequest(id)
			},
			shouldSkip: (id) => pendingDeletes.has(id) || pendingDeletes.isInFlight(id),
			isAlreadyDeleted: isNotFoundDeleteError,
			onSuccess: (id) => {
				Analytics.event('custom_tab_title_deleted')
				removeFromInventoryCache(queryClient, id)
				resetActiveTitleIfMatched(id)
			},
		})
		if (result.completed.length > 0) {
			queryClient.invalidateQueries({ queryKey: marketKeys.inventoryAll })
			queryClient.invalidateQueries({ queryKey: marketKeys.itemsAll })
		}
	})().finally(() => {
		replayPromise = null
	})
	return replayPromise
}

export function usePendingCustomTitleDeleteIds(): ReadonlySet<string> {
	const ids = useSyncExternalStore(
		subscribePendingIds,
		getPendingIdsSnapshot,
		getPendingIdsSnapshot
	)

	useEffect(() => {
		void ensureHydrated()
	}, [])

	return useMemo(() => new Set(ids), [ids])
}

export function useDeleteCustomTitle() {
	const queryClient = useQueryClient()

	useEffect(() => {
		ensureUnloadListeners()
		void replayPendingCustomTitleDeletes(queryClient)
	}, [queryClient])

	return async (target: { id: string; value: string; name?: string }) => {
		ensureUnloadListeners()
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
