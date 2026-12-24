import type { PomodoroSettings } from '@/common/types/pomodoro.interface'

export const DEFAULT_SETTINGS: PomodoroSettings = {
	workTime: 25,
	shortBreakTime: 5,
	longBreakTime: 15,
	cyclesBeforeLongBreak: 4,
	alarmEnabled: true,
}
