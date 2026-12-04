import type { ReminderSetting } from '@/services/notification-settings/notification-settings.interface'

const OCCASION_KIND = 'occasion.daily'
export const MOOD_REMINDER = 'mood.daily'
const DEFAULT_QUIET = { from: '23:00', to: '07:00' } as const

interface Muted {
	mutedKinds: string[]
}

interface Quiet {
	quietFrom: string | null
	quietTo: string | null
}

export function isOccasionOn(preferences: Muted): boolean {
	return !preferences.mutedKinds.includes(OCCASION_KIND)
}

export function occasionChange(preferences: Muted, on: boolean): Muted {
	const others = preferences.mutedKinds.filter((kind) => kind !== OCCASION_KIND)

	return { mutedKinds: on ? others : [...others, OCCASION_KIND] }
}

export function isQuietOn(quiet: Quiet): boolean {
	return quiet.quietFrom !== null && quiet.quietTo !== null
}

export function quietChange(on: boolean): Quiet {
	if (!on) return { quietFrom: null, quietTo: null }

	return { quietFrom: DEFAULT_QUIET.from, quietTo: DEFAULT_QUIET.to }
}

export function clockText(time: string): string {
	const trimmed = time.replace(/^0(\d)/, '$1')

	return trimmed.replace(/\d/g, (digit) => Number(digit).toLocaleString('fa-IR'))
}

export function isMoodReminderOn(reminders: ReminderSetting[]): boolean {
	const mood = reminders.find((item) => item.kind === MOOD_REMINDER)

	return mood ? mood.enabled : true
}
