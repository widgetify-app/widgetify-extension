import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMainClient } from '@/services/api'
import type { ReminderChange, ReminderSetting } from './notification-settings.interface'
import { notificationSettingsKeys } from './notification-settings.keys'
import { applyReminderChange, readReminders } from './read-notification-settings'

interface UpdateReminder {
	kind: string
	change: ReminderChange
}

export function useReminders(enabled: boolean) {
	return useQuery({
		queryKey: notificationSettingsKeys.reminders,
		enabled,
		queryFn: async () => {
			const { data } = await getMainClient().get<unknown>(
				'/v2/notifications/reminders'
			)

			return readReminders(data)
		},
	})
}

export function useUpdateReminder() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationKey: notificationSettingsKeys.updateReminder,
		mutationFn: async ({ kind, change }: UpdateReminder) => {
			await getMainClient().put<unknown>(
				`/v2/notifications/reminders/${kind}`,
				change
			)
		},
		onMutate: async ({ kind, change }) => {
			await queryClient.cancelQueries({
				queryKey: notificationSettingsKeys.reminders,
			})

			const previous = queryClient.getQueryData<ReminderSetting[]>(
				notificationSettingsKeys.reminders
			)

			if (previous) {
				queryClient.setQueryData(
					notificationSettingsKeys.reminders,
					applyReminderChange(previous, kind, change)
				)
			}

			return { previous }
		},
		onError: (_error, _change, context) => {
			if (context?.previous) {
				queryClient.setQueryData(
					notificationSettingsKeys.reminders,
					context.previous
				)
			}
		},
		onSettled: () =>
			queryClient.invalidateQueries({
				queryKey: notificationSettingsKeys.reminders,
			}),
	})
}
