import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { showToast } from '@/common/toast'
import { Button, SettingRow, SettingsGroup, ToggleSwitch } from '@/components/ui'
import { useAuth } from '@/context/auth.context'
import { useGeneralSetting } from '@/context/general-setting.context'
import { PushSetting } from '@/features/push/push-setting'
import {
	useNotificationPreferences,
	useUpdateNotificationPreferences,
} from '@/services/notification-settings/notification-preferences.hook'
import type { PreferenceChanges } from '@/services/notification-settings/notification-settings.interface'
import {
	useReminders,
	useUpdateReminder,
} from '@/services/notification-settings/reminders.hook'
import {
	clockText,
	isMoodReminderOn,
	isOccasionOn,
	isQuietOn,
	MOOD_REMINDER,
	occasionChange,
	quietChange,
} from './utils/notification-options'

function saveFailed() {
	showToast(t('setting.notifications.saveFailed'), 'error')
	Analytics.event('notification_settings_save_failed')
}

function SoundRow() {
	const { notificationSound, updateSetting } = useGeneralSetting()

	const toggle = () => {
		const on = !notificationSound

		updateSetting('notificationSound', on)
		Analytics.event('notification_sound_toggled', { on })
	}

	return (
		<SettingRow
			label={t('setting.notifications.soundTitle')}
			hint={t('setting.notifications.soundHint')}
		>
			<ToggleSwitch
				label={t('setting.notifications.soundTitle')}
				enabled={notificationSound}
				onToggle={toggle}
			/>
		</SettingRow>
	)
}

function SkeletonRow() {
	return (
		<div className="flex items-center gap-3 px-3 py-3 min-h-14">
			<div className="flex flex-col flex-1 gap-2">
				<span className="h-3 rounded-full w-28 animate-pulse bg-fill-2" />
				<span className="h-2.5 rounded-full w-44 animate-pulse bg-fill-2" />
			</div>
			<span className="w-10 h-6 rounded-full animate-pulse bg-fill-2" />
		</div>
	)
}

function AccountSettings() {
	const preferences = useNotificationPreferences(true)
	const reminders = useReminders(true)
	const { mutate: updatePreferences } = useUpdateNotificationPreferences()
	const { mutate: updateReminder } = useUpdateReminder()

	if (preferences.isPending || reminders.isPending) {
		return (
			<SettingsGroup title={t('setting.notifications.groupKinds')}>
				<SkeletonRow />
				<SkeletonRow />
			</SettingsGroup>
		)
	}

	if (preferences.isError || reminders.isError) {
		const retry = () => {
			preferences.refetch()
			reminders.refetch()
		}

		return (
			<div className="flex items-center justify-between gap-3 px-4 py-3 border min-h-14 rounded-2xl bg-surface-2 border-surface-3">
				<p className="text-sm text-fg-muted">
					{t('setting.notifications.loadFailed')}
				</p>
				<Button size="sm" variant="outline" onClick={retry}>
					{t('setting.notifications.retry')}
				</Button>
			</div>
		)
	}

	const data = preferences.data
	const moodOn = isMoodReminderOn(reminders.data)
	const occasionOn = isOccasionOn(data)
	const quietOn = isQuietOn(data)

	const save = (changes: PreferenceChanges, onSaved: () => void) => {
		updatePreferences(changes, { onSuccess: onSaved, onError: saveFailed })
	}

	const toggleOccasions = () => {
		const on = !occasionOn

		save(occasionChange(data, on), () =>
			Analytics.event('notification_occasions_toggled', { on })
		)
	}

	const toggleQuiet = () => {
		const on = !quietOn

		save(quietChange(on), () => Analytics.event('notification_quiet_toggled', { on }))
	}

	const toggleMood = () => {
		const on = !moodOn

		updateReminder(
			{ kind: MOOD_REMINDER, change: { enabled: on } },
			{
				onSuccess: () => Analytics.event('notification_reminder_toggled', { on }),
				onError: saveFailed,
			}
		)
	}

	return (
		<>
			<SettingsGroup title={t('setting.notifications.groupKinds')}>
				<SettingRow
					label={t('setting.notifications.moodTitle')}
					hint={t('setting.notifications.moodHint')}
				>
					<ToggleSwitch
						label={t('setting.notifications.moodTitle')}
						enabled={moodOn}
						onToggle={toggleMood}
					/>
				</SettingRow>
				<SettingRow
					label={t('setting.notifications.occasionsTitle')}
					hint={t('setting.notifications.occasionsHint')}
				>
					<ToggleSwitch
						label={t('setting.notifications.occasionsTitle')}
						enabled={occasionOn}
						onToggle={toggleOccasions}
					/>
				</SettingRow>
			</SettingsGroup>
			<SettingsGroup title={t('setting.notifications.groupQuiet')}>
				<SettingRow
					label={t('setting.notifications.quietTitle')}
					hint={
						quietOn && data.quietFrom && data.quietTo
							? t('setting.notifications.quietRange', {
									from: clockText(data.quietFrom),
									to: clockText(data.quietTo),
								})
							: undefined
					}
				>
					<ToggleSwitch
						label={t('setting.notifications.quietTitle')}
						enabled={quietOn}
						onToggle={toggleQuiet}
					/>
				</SettingRow>
			</SettingsGroup>
		</>
	)
}

export function NotificationsSettingTab() {
	const { isAuthenticated } = useAuth()

	return (
		<div className="flex flex-col gap-5">
			<SettingsGroup title={t('setting.notifications.groupBrowser')}>
				<PushSetting />
				<SoundRow />
			</SettingsGroup>
			{isAuthenticated ? (
				<AccountSettings />
			) : (
				<p className="px-1 text-xs leading-relaxed text-fg-muted">
					{t('setting.notifications.signInHint')}
				</p>
			)}
		</div>
	)
}
