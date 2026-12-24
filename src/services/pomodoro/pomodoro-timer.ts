import type { AxiosResponse } from 'axios'
import { getMainClient, QUICK_REQUEST } from '@/services/api'
import type { ServerPomodoroTimer } from './pomodoro.interface'

type Answer = Promise<AxiosResponse<ServerPomodoroTimer>>

const dataOf = async (answer: Answer) => (await answer).data

export function getPomodoroTimer(timeout = QUICK_REQUEST.timeout) {
	return dataOf(getMainClient().get('/pomodoro/timer', { timeout }))
}

export function startPomodoroTimer(minutes: number) {
	return dataOf(
		getMainClient().post(
			'/pomodoro/timer/start',
			{ mode: 'WORK', minutes },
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
