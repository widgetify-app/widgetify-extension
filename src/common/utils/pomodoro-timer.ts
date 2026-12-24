import type {
	PomodoroSettings,
	PomodoroTimer,
	TimerMode,
} from '../types/pomodoro.interface'

type Lengths = Pick<PomodoroSettings, 'workTime' | 'shortBreakTime'>

const MINUTE_MS = 60_000
const MISSED_END_MS = 60_000
const BACKGROUND_GRACE_MS = 3000
const ASK_ACTIVE_EVERY_MS = 5 * MINUTE_MS
const ASK_IDLE_EVERY_MS = 30 * MINUTE_MS

const LENGTHS: Record<TimerMode, { initial: number; max: number }> = {
	work: { initial: 25, max: 90 },
	'short-break': { initial: 5, max: 30 },
}

const MODES: TimerMode[] = ['work', 'short-break']

export function minutesOf(mode: TimerMode, settings: Lengths | null): number {
	const saved = mode === 'work' ? settings?.workTime : settings?.shortBreakTime
	const { initial, max } = LENGTHS[mode]

	if (saved === undefined || !Number.isFinite(saved)) return initial
	return Math.min(max, Math.max(1, Math.round(saved)))
}

export function idleTimer(
	mode: TimerMode,
	kept: Partial<PomodoroTimer> = {}
): PomodoroTimer {
	return {
		mode,
		status: 'idle',
		minutes: 0,
		endsAt: null,
		remainingMs: null,
		runId: null,
		isSynced: false,
		isDayFull: kept.isDayFull ?? false,
		isBanned: kept.isBanned ?? false,
		finished: kept.finished ?? null,
	}
}

export function startTimer(
	mode: TimerMode,
	minutes: number,
	now: number,
	kept: Partial<PomodoroTimer> = {}
): PomodoroTimer {
	return {
		...idleTimer(mode, kept),
		status: 'running',
		minutes,
		endsAt: now + minutes * MINUTE_MS,
	}
}

export function pauseTimer(timer: PomodoroTimer, now: number): PomodoroTimer {
	return {
		...timer,
		status: 'paused',
		endsAt: null,
		remainingMs: millisecondsLeft(timer, now),
	}
}

export function resumeTimer(timer: PomodoroTimer, now: number): PomodoroTimer {
	return {
		...timer,
		status: 'running',
		endsAt: now + millisecondsLeft(timer, now),
		remainingMs: null,
	}
}

function millisecondsLeft(timer: PomodoroTimer, now: number): number {
	if (timer.status === 'running') return Math.max(0, (timer.endsAt ?? now) - now)
	return timer.remainingMs ?? 0
}

export function secondsLeft(
	timer: PomodoroTimer | null,
	settings: Lengths | null,
	now: number
): number {
	if (!timer || timer.status === 'idle') {
		return minutesOf(timer?.mode ?? 'work', settings) * 60
	}
	return Math.ceil(millisecondsLeft(timer, now) / 1000)
}

export function isTimerDue(timer: PomodoroTimer | null, now: number): boolean {
	return timer?.status === 'running' && timer.endsAt !== null && timer.endsAt <= now
}

export function finishTimer(
	timer: PomodoroTimer,
	settings: Lengths | null,
	now: number,
	isPageOpen: boolean
): PomodoroTimer {
	const kept = { ...timer, finished: { mode: timer.mode, at: now } }

	if (timer.mode === 'work' && isPageOpen && !isMissedEnd(timer, now)) {
		return startTimer('short-break', minutesOf('short-break', settings), now, kept)
	}
	return idleTimer('work', kept)
}

export function isMissedEnd(timer: PomodoroTimer, now: number): boolean {
	return now - (timer.endsAt ?? now) > MISSED_END_MS
}

export function isUncounted(timer: PomodoroTimer | null, isSignedIn: boolean): boolean {
	if (!timer || !isSignedIn || timer.mode !== 'work' || timer.status === 'idle') {
		return false
	}
	return !timer.isSynced || timer.isDayFull
}

export function shouldAskServer(
	timer: PomodoroTimer | null,
	askedAt: number,
	now: number
): boolean {
	if (!timer) return false
	const every = timer.status === 'idle' ? ASK_IDLE_EVERY_MS : ASK_ACTIVE_EVERY_MS
	return Math.abs(now - askedAt) >= every
}

export function alarmTimeOf(timer: PomodoroTimer | null): number | null {
	if (timer?.status !== 'running' || timer.endsAt === null) return null
	return timer.endsAt + BACKGROUND_GRACE_MS
}

export function isSameTimer(a: PomodoroTimer | null, b: PomodoroTimer | null): boolean {
	if (!a || !b) return a === b

	const { finished: endA, ...restA } = a
	const { finished: endB, ...restB } = b
	const keys = Object.keys(restA) as (keyof typeof restA)[]

	return (
		endA?.at === endB?.at &&
		endA?.mode === endB?.mode &&
		keys.every((key) => restA[key] === restB[key])
	)
}

export function normalizePomodoroTimer(value: unknown): PomodoroTimer | null {
	if (!value || typeof value !== 'object') return null

	const timer = value as PomodoroTimer
	const isShown =
		MODES.includes(timer.mode) &&
		Number.isFinite(timer.minutes) &&
		(timer.status === 'idle' ||
			(timer.status === 'running' && Number.isFinite(timer.endsAt)) ||
			(timer.status === 'paused' && Number.isFinite(timer.remainingMs)))

	return isShown ? timer : null
}
