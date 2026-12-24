import type { AxiosResponse } from 'axios'
import type { TimerMode } from '@/common/types/pomodoro.interface'
import { getMainClient, QUICK_REQUEST } from '@/services/api'
import type { ServerPomodoroTimer } from './pomodoro.interface'

type Answer = Promise<AxiosResponse<ServerPomodoroTimer>>

const dataOf = async (answer: Answer) => (await answer).data

export function getPomodoroTimer() {
	return dataOf(getMainClient().get('/pomodoro/timer', QUICK_REQUEST))
}

export function startPomodoroTimer(mode: TimerMode, minutes: number) {
	return dataOf(
		getMainClient().post(
			'/pomodoro/timer/start',
			{ mode: mode === 'work' ? 'WORK' : 'SHORT_BREAK', minutes },
			QUICK_REQUEST
		)
	)
}

export function pausePomodoroTimer() {
	return dataOf(getMainClient().post('/pomodoro/timer/pause', null, QUICK_REQUEST))
}

export function resumePomodoroTimer() {
	return dataOf(getMainClient().post('/pomodoro/timer/resume', null, QUICK_REQUEST))
}

export function resetPomodoroTimer() {
	return dataOf(getMainClient().post('/pomodoro/timer/reset', null, QUICK_REQUEST))
}
