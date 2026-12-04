import { describe, expect, it } from 'bun:test'
import { inboxPhase } from '../utils/inbox-phase'

describe('inboxPhase', () => {
	it('is loading while there is no answer and no failure', () => {
		expect(inboxPhase(false, false)).toBe('loading')
	})

	it('is failed only when there is no data to show', () => {
		expect(inboxPhase(false, true)).toBe('failed')
	})

	it('stays ready with the data it has when a later refetch failed', () => {
		expect(inboxPhase(true, true)).toBe('ready')
	})

	it('is ready with data', () => {
		expect(inboxPhase(true, false)).toBe('ready')
	})
})
