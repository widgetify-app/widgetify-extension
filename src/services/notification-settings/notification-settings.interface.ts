export interface NotificationPreferences {
	pushEnabled: boolean
	mutedKinds: string[]
	quietFrom: string | null
	quietTo: string | null
}

export type PreferenceChanges = Partial<NotificationPreferences>

export interface ReminderSetting {
	kind: string
	enabled: boolean
	time: string
	tz: string
}

export interface ReminderChange {
	enabled?: boolean
	time?: string
}
