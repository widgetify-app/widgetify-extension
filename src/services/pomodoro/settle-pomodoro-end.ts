import {
	type FinishedPomodoro,
	finishDuePomodoro,
	readPomodoroTimer,
	writePomodoroTimer,
} from '@/common/utils/pomodoro-store'
import { isSameTimer, isTimerDue } from '@/common/utils/pomodoro-timer'
import { adoptServerTimer, hasEndedOnServer } from './adopt-server-timer'
import { getPomodoroTimer } from './pomodoro-timer'

const END_LOCK = 'pomodoro-end'
const ANSWER_WITHIN_MS = 2500

export async function settlePomodoroEnd(
	isPageOpen: boolean
): Promise<FinishedPomodoro | null> {
	return navigator.locks.request(END_LOCK, { ifAvailable: true }, async (lock) => {
		const timer = lock && (await readPomodoroTimer())
		if (!timer || !isTimerDue(timer, Date.now())) return null

		if (timer.isSynced) {
			const server = await getPomodoroTimer(ANSWER_WITHIN_MS).catch(() => null)

			if (server && !hasEndedOnServer(timer, server)) {
				if (isSameTimer(timer, await readPomodoroTimer())) {
					await writePomodoroTimer(adoptServerTimer(timer, server, Date.now()))
				}
				return null
			}
		}

		return finishDuePomodoro(isPageOpen)
	})
}
