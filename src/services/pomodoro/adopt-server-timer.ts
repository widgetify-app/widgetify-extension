import type { PomodoroTimer } from '@/common/types/pomodoro.interface'
import { idleTimer } from '@/common/utils/pomodoro-timer'
import type { ServerPomodoroTimer } from './pomodoro.interface'

export function adoptServerTimer(
	current: PomodoroTimer | null,
	server: ServerPomodoroTimer,
	now: number
): PomodoroTimer {
	const kept = {
		finished: current?.finished ?? null,
		isDayFull: server.countedToday >= server.dailyCapMinutes,
		isBanned: server.banned,
	}

	if (server.banned) return idleTimer('work', kept)

	if (server.state === 'RUNNING' || server.state === 'PAUSED') {
		const isRunning = server.state === 'RUNNING'
		const mode = server.mode === 'WORK' ? 'work' : 'short-break'
		const serverEndsAt = isRunning ? Date.parse(server.endsAt ?? '') : 0
		const serverNow = isRunning ? Date.parse(server.serverTime) : 0

		if (
			isRunning &&
			(!Number.isFinite(serverEndsAt) || !Number.isFinite(serverNow))
		) {
			return idleTimer(mode, kept)
		}

		return {
			...idleTimer(mode, kept),
			status: isRunning ? 'running' : 'paused',
			minutes: server.plannedMinutes,
			endsAt: isRunning ? now + serverEndsAt - serverNow : null,
			remainingMs: isRunning ? null : server.remainingMs,
			runId: server.runId,
			isSynced: true,
		}
	}

	if (current && current.status !== 'idle' && !current.isSynced) {
		return { ...current, ...kept }
	}
	return idleTimer(current?.mode ?? 'work', kept)
}

export function hasEndedOnServer(
	timer: PomodoroTimer,
	server: ServerPomodoroTimer
): boolean {
	return server.state === 'FINISHED' && server.runId === timer.runId
}
