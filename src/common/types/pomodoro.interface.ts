export type TimerMode = 'work' | 'short-break'

export interface PomodoroSettings {
	workTime: number
	shortBreakTime: number
	longBreakTime: number
	cyclesBeforeLongBreak: number
	alarmEnabled: boolean
	isWindowOff?: boolean
}

export interface PomodoroTimer {
	mode: TimerMode
	status: 'idle' | 'running' | 'paused'
	minutes: number
	endsAt: number | null
	remainingMs: number | null
	runId: string | null
	isSynced: boolean
	isDayFull: boolean
	isBanned: boolean
	finished: { mode: TimerMode; at: number } | null
}
