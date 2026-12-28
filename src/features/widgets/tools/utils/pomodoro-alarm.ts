interface AlarmCheckInput {
	finishedWorkAt: number
	isSettingsLoaded: boolean
	isAlarmOn: boolean
	now: number
	holdMs: number
	lastPlayedAt: number
}

export function shouldPlayAlarm({
	finishedWorkAt,
	isSettingsLoaded,
	isAlarmOn,
	now,
	holdMs,
	lastPlayedAt,
}: AlarmCheckInput): boolean {
	if (!isSettingsLoaded || !isAlarmOn || finishedWorkAt <= 0) return false
	if (finishedWorkAt === lastPlayedAt) return false
	return now - finishedWorkAt <= holdMs
}
