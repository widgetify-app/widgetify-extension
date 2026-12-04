import type { GiftInboxItem } from '@/services/gifts/gifts.interface'

const TEHRAN = 'Asia/Tehran'
const DAY_MS = 24 * 60 * 60 * 1000
const SLACK_MS = 2000

export const REFRESH_CAP_MS = 6 * 60 * 60 * 1000

export function tehranDayKey(ms: number): string {
	return new Intl.DateTimeFormat('en-CA', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		timeZone: TEHRAN,
	}).format(new Date(ms))
}

export function nextTehranDayStart(ms: number): number {
	const parts = new Intl.DateTimeFormat('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hourCycle: 'h23',
		timeZone: TEHRAN,
	}).formatToParts(new Date(ms))
	const read = (type: string) =>
		Number(parts.find((part) => part.type === type)?.value ?? 0)
	const sinceMidnight =
		((read('hour') * 60 + read('minute')) * 60 + read('second')) * 1000 + (ms % 1000)

	return ms - sinceMidnight + DAY_MS
}

export function nextRefreshAt(items: GiftInboxItem[], now: number): number | null {
	const dailies = items.filter((item) => item.repeat === 'DAILY')

	if (dailies.length === 0) return null

	const upcoming = dailies
		.map((item) => (item.nextAt ? Date.parse(item.nextAt) : Number.NaN))
		.filter((time) => Number.isFinite(time) && time > now)

	return Math.min(nextTehranDayStart(now), ...upcoming)
}

export function refreshDelay(target: number, now: number): number {
	return Math.min(Math.max(target - now, 0) + SLACK_MS, REFRESH_CAP_MS)
}
