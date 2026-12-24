import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { getFromStorage, setToStorage } from '@/common/storage'
import type { PomodoroTimer, TimerMode } from '@/common/types/pomodoro.interface'
import { readPomodoroTimer, writePomodoroTimer } from '@/common/utils/pomodoro-store'
import {
	idleTimer,
	isSameTimer,
	minutesOf,
	pauseTimer,
	resumeTimer,
	shouldAskServer,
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
import { settlePomodoroEnd } from '@/services/pomodoro/settle-pomodoro-end'

const SYNC_LOCK = 'pomodoro-sync'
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

	if (mode === 'work' && (await isSignedIn())) {
		try {
			const server = await startPomodoroTimer(minutes)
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

export async function syncPomodoro({ isForced = false } = {}) {
	await navigator.locks.request(SYNC_LOCK, { ifAvailable: true }, async (lock) => {
		if (lock) await askServer(isForced)
	})
}

async function askServer(isForced: boolean) {
	const before = await readPomodoroTimer()
	const askedAt = (await getFromStorage('pomodoro_checked_at')) ?? 0
	if (!isForced && !shouldAskServer(before, askedAt, Date.now())) return
	if (!(await isSignedIn())) return

	await setToStorage('pomodoro_checked_at', Date.now())

	try {
		const server = await getPomodoroTimer()
		const now = Date.now()
		const isEnding =
			before?.status === 'running' && (before.endsAt ?? 0) - now < NEAR_END_MS
		if (isEnding || !isSameTimer(before, await readPomodoroTimer())) return

		const next = adoptServerTimer(before, server, now)
		const isNothing = !before && next.status === 'idle' && !next.isBanned
		if (!isNothing && !isSameTimer(before, next)) await writePomodoroTimer(next)
	} catch {}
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
	const finished = await settlePomodoroEnd(true)
	if (finished && !finished.isMissed) notifyEnd(finished.ended.mode)
}
