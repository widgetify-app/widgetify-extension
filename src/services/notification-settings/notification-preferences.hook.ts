import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMainClient } from '@/services/api'
import type {
	NotificationPreferences,
	PreferenceChanges,
} from './notification-settings.interface'
import { notificationSettingsKeys } from './notification-settings.keys'
import { readPreferences } from './read-notification-settings'

const PREFERENCES_PATH = '/v2/notifications/preferences'

export function useNotificationPreferences(enabled: boolean) {
	return useQuery({
		queryKey: notificationSettingsKeys.preferences,
		enabled,
		queryFn: async () => {
			const { data } = await getMainClient().get<unknown>(PREFERENCES_PATH)

			return readPreferences(data)
		},
	})
}

export function useUpdateNotificationPreferences() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationKey: notificationSettingsKeys.updatePreferences,
		mutationFn: async (changes: PreferenceChanges) => {
			const { data } = await getMainClient().patch<unknown>(
				PREFERENCES_PATH,
				changes
			)

			return readPreferences(data)
		},
		onMutate: async (changes) => {
			await queryClient.cancelQueries({
				queryKey: notificationSettingsKeys.preferences,
			})

			const previous = queryClient.getQueryData<NotificationPreferences>(
				notificationSettingsKeys.preferences
			)

			if (previous) {
				queryClient.setQueryData(notificationSettingsKeys.preferences, {
					...previous,
					...changes,
				})
			}

			return { previous }
		},
		onError: (_error, _changes, context) => {
			if (context?.previous) {
				queryClient.setQueryData(
					notificationSettingsKeys.preferences,
					context.previous
				)
			}
		},
		onSettled: () =>
			queryClient.invalidateQueries({
				queryKey: notificationSettingsKeys.preferences,
			}),
	})
}
