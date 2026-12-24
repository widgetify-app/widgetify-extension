import { getFromStorage, setToStorage, watchStorage } from '../storage'
import type { PomodoroTimer } from '../types/pomodoro.interface'
import {
	finishTimer,
	isMissedEnd,
	isTimerDue,
	normalizePomodoroTimer,
} from './pomodoro-timer'

const FINISH_LOCK = 'pomodoro-finish'

export async function readPomodoroTimer(): Promise<PomodoroTimer | null> {
	return normalizePomodoroTimer(await getFromStorage('pomodoro_timer'))
}

export async function writePomodoroTimer(timer: PomodoroTimer) {
	await setToStorage('pomodoro_timer', timer)
}

export function watchPomodoroTimer(callback: (timer: PomodoroTimer | null) => void) {
	return watchStorage('pomodoro_timer', (value) =>
		callback(normalizePomodoroTimer(value))
	)
}

interface FinishedPomodoro {
	ended: PomodoroTimer
	next: PomodoroTimer
	isMissed: boolean
}

export async function finishDuePomodoro(
	isPageOpen: boolean
): Promise<FinishedPomodoro | null> {
	return navigator.locks.request(FINISH_LOCK, async () => {
		const ended = await readPomodoroTimer()
		const now = Date.now()
		if (!ended || !isTimerDue(ended, now)) return null

		const settings = await getFromStorage('pomodoro_settings')
		const next = finishTimer(ended, settings, now, isPageOpen)
		await writePomodoroTimer(next)

		return { ended, next, isMissed: isMissedEnd(ended, now) }
	})
}
