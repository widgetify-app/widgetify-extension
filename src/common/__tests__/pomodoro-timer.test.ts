import { describe, expect, it } from 'bun:test'
import {
	alarmTimeOf,
	finishTimer,
	idleTimer,
	isSameTimer,
	isTimerDue,
	isUncounted,
	minutesOf,
	normalizePomodoroTimer,
	pauseTimer,
	resumeTimer,
	secondsLeft,
	shouldAskServer,
	startTimer,
} from '../utils/pomodoro-timer'

const MINUTE = 60_000
const NOW = 1_800_000_000_000
const settings = { workTime: 25, shortBreakTime: 5 }

describe('a local timer', () => {
	it('counts down to its end and is due exactly then', () => {
		const timer = startTimer('work', 25, NOW)

		expect(secondsLeft(timer, settings, NOW)).toBe(1500)
		expect(secondsLeft(timer, settings, NOW + 500)).toBe(1500)
		expect(secondsLeft(timer, settings, NOW + 1000)).toBe(1499)
		expect(secondsLeft(timer, settings, NOW + 60 * MINUTE)).toBe(0)
		expect(isTimerDue(timer, NOW + 25 * MINUTE - 1)).toBe(false)
		expect(isTimerDue(timer, NOW + 25 * MINUTE)).toBe(true)
	})

	it('keeps the time left while paused, however long the pause is', () => {
		const paused = pauseTimer(startTimer('work', 25, NOW), NOW + 10 * MINUTE)

		expect(secondsLeft(paused, settings, NOW + 500 * MINUTE)).toBe(900)
		expect(isTimerDue(paused, NOW + 500 * MINUTE)).toBe(false)

		const resumed = resumeTimer(paused, NOW + 500 * MINUTE)

		expect(secondsLeft(resumed, settings, NOW + 505 * MINUTE)).toBe(600)
	})

	it('does not follow a length that changes while it runs', () => {
		const timer = startTimer('work', 5, NOW)
		const longer = { workTime: 90, shortBreakTime: 5 }

		expect(secondsLeft(timer, longer, NOW + MINUTE)).toBe(240)
		expect(isTimerDue(timer, NOW + 5 * MINUTE)).toBe(true)
	})

	it('shows the chosen length while it waits', () => {
		expect(secondsLeft(null, settings, NOW)).toBe(1500)
		expect(secondsLeft(null, null, NOW)).toBe(1500)
		expect(secondsLeft(idleTimer('short-break'), settings, NOW)).toBe(300)
	})
})

describe('minutesOf', () => {
	it('keeps an old or broken saved length inside what the server accepts', () => {
		const odd = { workTime: 120, shortBreakTime: 0 }

		expect(minutesOf('work', odd)).toBe(90)
		expect(minutesOf('short-break', odd)).toBe(1)
		expect(minutesOf('work', { workTime: 24.6, shortBreakTime: 45 })).toBe(25)
		expect(minutesOf('short-break', { workTime: 25, shortBreakTime: 45 })).toBe(30)
		expect(minutesOf('work', { workTime: Number.NaN, shortBreakTime: 5 })).toBe(25)
	})
})

describe('finishTimer', () => {
	const due = NOW + 25 * MINUTE
	const work = { ...startTimer('work', 25, NOW), isSynced: true, isDayFull: true }

	it('starts the break after work when a page is open', () => {
		const next = finishTimer(work, settings, due + 1000, true)

		expect(next).toMatchObject({
			mode: 'short-break',
			status: 'running',
			minutes: 5,
			endsAt: due + 1000 + 5 * MINUTE,
			isSynced: false,
			isDayFull: true,
			finished: { mode: 'work', at: due + 1000 },
		})
	})

	it('waits for a start when nothing is open, or when the end was missed', () => {
		const waiting = { mode: 'work', status: 'idle', endsAt: null }

		expect(finishTimer(work, settings, due + 1000, false)).toMatchObject(waiting)
		expect(finishTimer(work, settings, due + 61_000, true)).toMatchObject(waiting)
	})

	it('goes back to work after a break and never starts it', () => {
		const rest = startTimer('short-break', 5, NOW)

		expect(finishTimer(rest, settings, NOW + 5 * MINUTE, true)).toMatchObject({
			mode: 'work',
			status: 'idle',
			finished: { mode: 'short-break' },
		})
	})
})

describe('isUncounted', () => {
	const local = startTimer('work', 25, NOW)

	it('marks work that a signed in person does without the server, or past the cap', () => {
		expect(isUncounted(local, true)).toBe(true)
		expect(isUncounted({ ...local, isSynced: true }, true)).toBe(false)
		expect(isUncounted({ ...local, isSynced: true, isDayFull: true }, true)).toBe(
			true
		)
	})

	it('stays quiet for guests, breaks and a timer that is not started', () => {
		expect(isUncounted(local, false)).toBe(false)
		expect(isUncounted(startTimer('short-break', 5, NOW), true)).toBe(false)
		expect(isUncounted(idleTimer('work'), true)).toBe(false)
		expect(isUncounted(null, true)).toBe(false)
	})
})

describe('shouldAskServer', () => {
	const running = { ...startTimer('work', 25, NOW), isSynced: true }
	const minutesAgo = (minutes: number) => NOW - minutes * MINUTE

	it('never asks for someone who has not used the timer in this browser', () => {
		expect(shouldAskServer(null, 0, NOW)).toBe(false)
	})

	it('asks at most every 5 minutes while a timer is active', () => {
		expect(shouldAskServer(running, minutesAgo(4), NOW)).toBe(false)
		expect(shouldAskServer(running, minutesAgo(5), NOW)).toBe(true)
		expect(shouldAskServer(pauseTimer(running, NOW), minutesAgo(5), NOW)).toBe(true)
	})

	it('asks at most every 30 minutes while nothing runs', () => {
		expect(shouldAskServer(idleTimer('work'), minutesAgo(29), NOW)).toBe(false)
		expect(shouldAskServer(idleTimer('work'), minutesAgo(30), NOW)).toBe(true)
	})

	it('asks again when the clock was moved back', () => {
		expect(shouldAskServer(running, NOW + 60 * MINUTE, NOW)).toBe(true)
	})
})

describe('alarmTimeOf', () => {
	it('rings only for a running timer, after the pages had their chance', () => {
		const timer = startTimer('work', 25, NOW)

		expect(alarmTimeOf(timer)).toBe(NOW + 25 * MINUTE + 3000)
		expect(alarmTimeOf(pauseTimer(timer, NOW))).toBeNull()
		expect(alarmTimeOf(null)).toBeNull()
	})
})

describe('isSameTimer', () => {
	const timer = finishTimer(startTimer('work', 25, NOW), settings, NOW, false)
	const sorted = Object.fromEntries(Object.entries(timer).sort()) as typeof timer

	it('sees through the key order Chrome gives a stored object', () => {
		expect(JSON.stringify(sorted)).not.toBe(JSON.stringify(timer))
		expect(isSameTimer(timer, sorted)).toBe(true)
		expect(isSameTimer(null, null)).toBe(true)
	})

	it('notices any change', () => {
		expect(isSameTimer(timer, null)).toBe(false)
		expect(isSameTimer(timer, { ...timer, isSynced: true })).toBe(false)
		expect(isSameTimer(timer, { ...timer, finished: null })).toBe(false)
	})
})

describe('normalizePomodoroTimer', () => {
	it('keeps a good record', () => {
		const timer = startTimer('work', 25, NOW)

		expect(normalizePomodoroTimer(timer)).toEqual(timer)
	})

	it('drops what cannot be shown', () => {
		const timer = startTimer('work', 25, NOW)

		for (const broken of [
			null,
			'x',
			{},
			{ ...timer, mode: 'long-break' },
			{ ...timer, status: 'done' },
			{ ...timer, endsAt: 'soon' },
			{ ...timer, status: 'paused', remainingMs: null },
			{ ...timer, minutes: Number.NaN },
		]) {
			expect(normalizePomodoroTimer(broken)).toBeNull()
		}
	})
})
