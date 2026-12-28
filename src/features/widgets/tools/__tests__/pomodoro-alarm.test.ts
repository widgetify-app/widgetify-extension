import { describe, expect, it } from 'bun:test'
import { shouldPlayAlarm } from '../utils/pomodoro-alarm'

const BASE = {
	finishedWorkAt: 10_000,
	isSettingsLoaded: true,
	isAlarmOn: true,
	now: 12_000,
	holdMs: 5_000,
	lastPlayedAt: 0,
}

describe('shouldPlayAlarm', () => {
	it('waits until settings finish loading', () => {
		expect(shouldPlayAlarm({ ...BASE, isSettingsLoaded: false })).toBe(false)
	})

	it('plays when settings loaded with alarm on inside the hold window', () => {
		expect(shouldPlayAlarm(BASE)).toBe(true)
	})

	it('stays silent when the alarm setting is turned off', () => {
		expect(shouldPlayAlarm({ ...BASE, isAlarmOn: false })).toBe(false)
	})

	it('does not play for the same finished round twice', () => {
		expect(shouldPlayAlarm({ ...BASE, lastPlayedAt: 10_000 })).toBe(false)
	})

	it('does not play after the hold window or without a finish time', () => {
		expect(shouldPlayAlarm({ ...BASE, now: 15_001 })).toBe(false)
		expect(shouldPlayAlarm({ ...BASE, finishedWorkAt: 0 })).toBe(false)
	})
})
