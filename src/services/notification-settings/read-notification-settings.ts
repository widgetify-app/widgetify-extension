import type {
	NotificationPreferences,
	ReminderChange,
	ReminderSetting,
} from './notification-settings.interface'

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/
const DEFAULT_REMINDER_TIME = '09:00'
const DEFAULT_TIME_ZONE = 'Asia/Tehran'

type Json = Record<string, unknown>

function objectOf(value: unknown): Json | null {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return null

	return value as Json
}

function dataOf(reply: unknown): Json | null {
	return objectOf(objectOf(reply)?.data)
}

function textOf(value: unknown): string {
	return typeof value === 'string' ? value : ''
}

function clockOf(value: unknown): string | null {
	const text = textOf(value)

	return CLOCK.test(text) ? text : null
}

export function readPreferences(reply: unknown): NotificationPreferences {
	const data = dataOf(reply)
	const muted = Array.isArray(data?.mutedKinds) ? data.mutedKinds : []

	return {
		pushEnabled: data?.pushEnabled !== false,
		mutedKinds: muted.filter((kind): kind is string => typeof kind === 'string'),
		quietFrom: clockOf(data?.quietFrom),
		quietTo: clockOf(data?.quietTo),
	}
}

function readReminder(raw: unknown): ReminderSetting | null {
	const row = objectOf(raw)

	if (!row) return null

	const kind = textOf(row.kind)
	const time = clockOf(row.time)

	if (!kind || !time) return null

	return { kind, enabled: row.enabled !== false, time, tz: textOf(row.tz) }
}

export function readReminders(reply: unknown): ReminderSetting[] {
	const items = dataOf(reply)?.items

	if (!Array.isArray(items)) return []

	return items
		.map(readReminder)
		.filter((item): item is ReminderSetting => item !== null)
}

export function applyReminderChange(
	items: ReminderSetting[],
	kind: string,
	change: ReminderChange
): ReminderSetting[] {
	if (!items.some((item) => item.kind === kind)) {
		return [
			...items,
			{
				kind,
				enabled: change.enabled ?? true,
				time: change.time ?? DEFAULT_REMINDER_TIME,
				tz: DEFAULT_TIME_ZONE,
			},
		]
	}

	return items.map((item) => (item.kind === kind ? { ...item, ...change } : item))
}
