import { useMemo } from 'react'
import {
	type QueryClient,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query'
import { getMainClient, QUICK_REQUEST } from '@/services/api'
import { getFromStorage, removeFromStorage, setToStorage } from '@/common/storage'
import { whenIdle } from '@/common/utils/when-idle'
import { extensionKeys } from '@/services/extension/extension.keys'
import { buildNotifications, feedFromCopy, planMarkAll } from './notification-map'
import type {
	NotificationItem,
	NotificationsData,
	RawFeed,
} from './notification.interface'

export type {
	DialogNotificationItem,
	IslandNotificationItem,
	NotificationItem,
	NotificationsData,
} from './notification.interface'

interface SeenTarget {
	id: string
	source: 'inbox' | 'broadcast'
}

const closedThisSession = new Set<string>()

async function fetchNotifications({
	signal,
}: {
	signal: AbortSignal
}): Promise<NotificationsData> {
	const token = await getFromStorage('auth_token')
	const saved = token
		? feedFromCopy(await getFromStorage('notificationsFeed'), Date.now())
		: null

	if (saved) return buildNotifications(saved.items, saved.surfaces)

	await whenIdle()

	const response = await getMainClient().get<{ data: RawFeed }>(
		'/v2/notifications/feed',
		{ ...QUICK_REQUEST, signal }
	)

	const feed = response.data.data

	if (token) await setToStorage('notificationsFeed', { value: feed, at: Date.now() })

	return buildNotifications(
		feed.items,
		feed.surfaces,
		token ? new Set() : closedThisSession
	)
}

export async function refreshNotifications(queryClient: QueryClient) {
	await removeFromStorage('notificationsFeed')
	await queryClient.invalidateQueries({ queryKey: extensionKeys.notifications })
}

export function useGetNotifications() {
	return useQuery<NotificationsData>({
		queryKey: extensionKeys.notifications,
		retry: false,
		queryFn: fetchNotifications,
		staleTime: 5 * 60 * 1000, // 5 minutes
	})
}

export function useCloseableNotificationCount(): number {
	const { data } = useGetNotifications()
	return useMemo(
		() => (data?.cards || []).filter((item) => item.closeable).length,
		[data]
	)
}

function without(data: NotificationsData, ids: ReadonlySet<string>): NotificationsData {
	return {
		cards: data.cards.filter((item) => !ids.has(item.id as string)),
		island: data.island && ids.has(data.island.id) ? null : data.island,
		dialog: data.dialog && ids.has(data.dialog.id) ? null : data.dialog,
	}
}

export function useNotifyAsSeen() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: async ({ id, source }: SeenTarget) => {
			const client = getMainClient()
			const token = await getFromStorage('auth_token')

			if (!token) {
				closedThisSession.add(id)
				return
			}

			if (source === 'inbox') {
				await client.post('/v2/notifications/read', { ids: [id] })
				return
			}

			await client.post(`/v2/notifications/surfaces/${id}/dismiss`)
		},
		onMutate: async ({ id }: SeenTarget) => {
			await queryClient.cancelQueries({ queryKey: extensionKeys.notifications })
			const previous = queryClient.getQueryData<NotificationsData>(
				extensionKeys.notifications
			)
			if (previous) {
				queryClient.setQueryData(
					extensionKeys.notifications,
					without(previous, new Set([id]))
				)
			}
			return { previous }
		},
		onError: (_err, _id, context) => {
			if (context?.previous) {
				queryClient.setQueryData(extensionKeys.notifications, context.previous)
			}
		},
		onSettled: () => refreshNotifications(queryClient),
		mutationKey: extensionKeys.seenNotification,
	})
}

export function useMarkAllAsSeen() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async (cards: NotificationItem[]) => {
			const client = getMainClient()
			const token = await getFromStorage('auth_token')
			const plan = planMarkAll(cards)

			if (!token) {
				for (const id of [...plan.inbox, ...plan.broadcasts].flat()) {
					closedThisSession.add(id)
				}

				return
			}

			await Promise.all([
				...plan.inbox.map((ids) =>
					client.post('/v2/notifications/read', { ids })
				),
				...plan.broadcasts.map((ids) =>
					client.post('/v2/notifications/surfaces/dismiss', { ids })
				),
			])
		},
		onMutate: async (cards: NotificationItem[]) => {
			await queryClient.cancelQueries({ queryKey: extensionKeys.notifications })
			const previous = queryClient.getQueryData<NotificationsData>(
				extensionKeys.notifications
			)

			if (previous) {
				const plan = planMarkAll(cards)
				const marked = new Set([...plan.inbox, ...plan.broadcasts].flat())

				queryClient.setQueryData(
					extensionKeys.notifications,
					without(previous, marked)
				)
			}

			return { previous }
		},
		onError: (_err, _cards, context) => {
			if (context?.previous) {
				queryClient.setQueryData(extensionKeys.notifications, context.previous)
			}
		},
		onSettled: () => refreshNotifications(queryClient),
		mutationKey: extensionKeys.seenNotification,
	})
}
