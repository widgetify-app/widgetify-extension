import { describe, expect, it } from 'bun:test'
import { startTimer } from '@/common/utils/pomodoro-timer'
import type { ServerPomodoroTimer } from '@/services/pomodoro/pomodoro.interface'
import {
	adoptServerTimer,
	hasEndedOnServer,
} from '@/services/pomodoro/adopt-server-timer'

const NOW = 1_800_000_000_000
const MINUTE = 60_000

const server = (changes: Partial<ServerPomodoroTimer> = {}): ServerPomodoroTimer => ({
	state: 'IDLE',
	runId: null,
	mode: 'WORK',
	plannedMinutes: 0,
	endsAt: null,
	remainingMs: null,
	serverTime: '2026-12-24T10:00:00.000Z',
	countedToday: 0,
	dailyCapMinutes: 720,
	banned: false,
	...changes,
})

describe('adoptServerTimer', () => {
	it('measures the end from the server clock, not from this computer', () => {
		const running = server({
			state: 'RUNNING',
			runId: 'run-1',
			plannedMinutes: 25,
			endsAt: '2026-12-24T10:20:00.000Z',
		})

		expect(adoptServerTimer(null, running, NOW)).toMatchObject({
			status: 'running',
			mode: 'work',
			minutes: 25,
			endsAt: NOW + 20 * MINUTE,
			isSynced: true,
			runId: 'run-1',
		})
	})

	it('takes a paused timer and a break from another device', () => {
		const paused = server({
			state: 'PAUSED',
			mode: 'SHORT_BREAK',
			plannedMinutes: 5,
			remainingMs: 90_000,
		})

		expect(adoptServerTimer(null, paused, NOW)).toMatchObject({
			status: 'paused',
			mode: 'short-break',
			remainingMs: 90_000,
		})
	})

	it('stops a counted timer that was reset or finished somewhere else', () => {
		const mine = { ...startTimer('work', 25, NOW), isSynced: true }

		for (const state of ['IDLE', 'FINISHED'] as const) {
			expect(adoptServerTimer(mine, server({ state }), NOW).status).toBe('idle')
		}
	})

	it('leaves a timer that runs only here alone', () => {
		const mine = startTimer('short-break', 5, NOW)

		expect(adoptServerTimer(mine, server({ countedToday: 720 }), NOW)).toEqual({
			...mine,
			isDayFull: true,
		})
	})

	it('stops everything for a banned person, and keeps the last finish', () => {
		const finished = { mode: 'work' as const, at: NOW }
		const mine = { ...startTimer('work', 25, NOW), finished }

		expect(adoptServerTimer(mine, server({ banned: true }), NOW)).toMatchObject({
			status: 'idle',
			isBanned: true,
			finished,
		})
	})

	it('falls back to idle when a running server timer has invalid timestamps', () => {
		const finished = { mode: 'work' as const, at: NOW }
		const mine = { ...startTimer('work', 25, NOW), finished, isSynced: true }

		for (const bad of [
			server({ state: 'RUNNING', runId: 'run-1', endsAt: null }),
			server({ state: 'RUNNING', runId: 'run-1', endsAt: 'invalid-date' }),
			server({
				state: 'RUNNING',
				runId: 'run-1',
				endsAt: '2026-12-24T10:20:00.000Z',
				serverTime: 'invalid-date',
			}),
		]) {
			expect(adoptServerTimer(mine, bad, NOW)).toMatchObject({
				status: 'idle',
				mode: 'work',
				endsAt: null,
				finished,
			})
		}
	})
})

describe('hasEndedOnServer', () => {
	const mine = { ...startTimer('work', 25, NOW), isSynced: true, runId: 'run-1' }

	it('agrees when the server finished this very round', () => {
		expect(
			hasEndedOnServer(mine, server({ state: 'FINISHED', runId: 'run-1' }))
		).toBe(true)
	})

	it('does not when the round was paused, continued, reset or replaced elsewhere', () => {
		for (const other of [
			server({ state: 'PAUSED', runId: 'run-1', remainingMs: 1000 }),
			server({ state: 'RUNNING', runId: 'run-1' }),
			server({ state: 'IDLE' }),
			server({ state: 'RUNNING', runId: 'run-2' }),
			server({ state: 'FINISHED', runId: 'run-2' }),
		]) {
			expect(hasEndedOnServer(mine, other)).toBe(false)
		}
	})

	it('needs the same break to finish a break', () => {
		const rest = { ...mine, mode: 'short-break' as const }

		expect(
			hasEndedOnServer(rest, server({ state: 'RUNNING', mode: 'SHORT_BREAK' }))
		).toBe(false)
	})
})
