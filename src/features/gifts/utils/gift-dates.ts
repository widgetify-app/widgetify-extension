function zoneOrDevice(timeZone: string): string | undefined {
	try {
		new Intl.DateTimeFormat('en', { timeZone })

		return timeZone
	} catch {
		return undefined
	}
}

export function formatGiftDay(date: Date, timeZone: string): string {
	return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
		day: 'numeric',
		month: 'long',
		timeZone: zoneOrDevice(timeZone),
	}).format(date)
}

function dayKey(date: Date, timeZone: string): string {
	return new Intl.DateTimeFormat('en-CA', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		timeZone: zoneOrDevice(timeZone),
	}).format(date)
}

export function isSameDay(a: Date, b: Date, timeZone: string): boolean {
	return dayKey(a, timeZone) === dayKey(b, timeZone)
}
