export interface ServerPomodoroTimer {
	state: 'IDLE' | 'RUNNING' | 'PAUSED' | 'FINISHED'
	mode: 'WORK' | 'SHORT_BREAK' | 'LONG_BREAK'
	plannedMinutes: number
	endsAt: string | null
	remainingMs: number | null
	serverTime: string
	countedToday: number
	dailyCapMinutes: number
	banned: boolean
}
