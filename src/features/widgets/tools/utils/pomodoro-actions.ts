import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { getFromStorage, setToStorage } from '@/common/storage'
import type { PomodoroTimer, TimerMode } from '@/common/types/pomodoro.interface'
import {
	finishDuePomodoro,
	readPomodoroTimer,
	writePomodoroTimer,
} from '@/common/utils/pomodoro-store'
import {
	idleTimer,
	isSameTimer,
	minutesOf,
	pauseTimer,
	resumeTimer,
	startTimer,
} from '@/common/utils/pomodoro-timer'
import type { ApiError } from '@/services/api'
import { adoptServerTimer } from '@/services/pomodoro/adopt-server-timer'
import type { ServerPomodoroTimer } from '@/services/pomodoro/pomodoro.interface'
import {
	getPomodoroTimer,
	pausePomodoroTimer,
	resetPomodoroTimer,
	resumePomodoroTimer,
	startPomodoroTimer,
} from '@/services/pomodoro/pomodoro-timer'

const SYNC_EVERY_MS = 60_000
const NEAR_END_MS = 3000

async function isSignedIn() {
	return Boolean(await getFromStorage('auth_token'))
}

export async function playPomodoro(): Promise<boolean> {
	const current = await readPomodoroTimer()
	if (current?.status === 'running') return true
	if (current?.status === 'paused') {
		return change(resumeTimer(current, Date.now()), current, resumePomodoroTimer)
	}

	const mode = current?.mode ?? 'work'
	const minutes = minutesOf(mode, await getFromStorage('pomodoro_settings'))

	if (await isSignedIn()) {
		try {
			const server = await startPomodoroTimer(mode, minutes)
			await writePomodoroTimer(adoptServerTimer(current, server, Date.now()))
			return true
		} catch (error) {
			if ((error as ApiError).response?.status === 403) {
				await writePomodoroTimer(idleTimer('work', { isBanned: true }))
				return true
			}
			Analytics.event('pomodoro_start_uncounted')
		}
	}

	await writePomodoroTimer(startTimer(mode, minutes, Date.now(), current ?? {}))
	return true
}

async function change(
	next: PomodoroTimer,
	current: PomodoroTimer,
	tell: () => Promise<ServerPomodoroTimer>
): Promise<boolean> {
	await writePomodoroTimer(next)
	if (!current.isSynced) return true

	try {
		const server = await tell()
		await writePomodoroTimer(adoptServerTimer(next, server, Date.now()))
		return true
	} catch {
		await writePomodoroTimer(current)
		Analytics.event('pomodoro_action_failed')
		return false
	}
}

export async function pausePomodoro(): Promise<boolean> {
	const current = await readPomodoroTimer()
	if (current?.status !== 'running') return true
	return change(pauseTimer(current, Date.now()), current, pausePomodoroTimer)
}

export async function resetPomodoro(mode: TimerMode): Promise<boolean> {
	const current = (await readPomodoroTimer()) ?? idleTimer(mode)
	return change(idleTimer(mode, current), current, resetPomodoroTimer)
}

export async function syncPomodoro() {
	const checkedAt = (await getFromStorage('pomodoro_checked_at')) ?? 0
	if (Math.abs(Date.now() - checkedAt) < SYNC_EVERY_MS || !(await isSignedIn())) return

	await setToStorage('pomodoro_checked_at', Date.now())
	const before = await readPomodoroTimer()

	try {
		const server = await getPomodoroTimer()
		const now = Date.now()
		const isEnding =
			before?.status === 'running' && (before.endsAt ?? 0) - now < NEAR_END_MS
		if (isEnding || !isSameTimer(before, await readPomodoroTimer())) return

		const next = adoptServerTimer(before, server, now)
		if (!isSameTimer(before, next)) await writePomodoroTimer(next)
	} catch {}
}

async function moveBreakToServer(local: PomodoroTimer) {
	for (const isLastTry of [false, true]) {
		try {
			const server = await startPomodoroTimer(local.mode, local.minutes)

			if (server.mode === 'SHORT_BREAK') {
				if (isSameTimer(local, await readPomodoroTimer())) {
					await writePomodoroTimer(adoptServerTimer(local, server, Date.now()))
				}
				return
			}
		} catch {
			return
		}
		if (!isLastTry) await new Promise((resolve) => setTimeout(resolve, NEAR_END_MS))
	}
}

function notifyEnd(mode: TimerMode) {
	if (typeof Notification === 'undefined' || Notification.permission !== 'granted')
		return

	new Notification(t('widgets.tools.tab.pomodoroTitle'), {
		body:
			mode === 'work'
				? t('widgets.pomodoro.notify.workDone')
				: t('widgets.pomodoro.notify.breakDone'),
		dir: 'rtl',
	})
}

export async function finishPomodoro() {
	const finished = await finishDuePomodoro(true)
	if (!finished) return

	const { ended, next, isMissed } = finished
	if (!isMissed) notifyEnd(ended.mode)
	if (ended.isSynced && next.status === 'running') await moveBreakToServer(next)
}
