import { describe, expect, it } from 'bun:test'
import { instructionLink } from '../utils/instruction-link'

describe('instructionLink', () => {
	it('has no link when the gift has no instruction or the instruction has no link', () => {
		expect(instructionLink(null)).toBeNull()
		expect(instructionLink({ text: 'x', link: null })).toBeNull()
	})

	it('resolves a path the app understands into an in-app action', () => {
		expect(instructionLink({ text: 'x', link: '/market' })).toEqual({
			kind: 'internal',
			event: 'openMarketModal',
			payload: {},
		})
		expect(instructionLink({ text: 'x', link: '/settings/appearance' })).toEqual({
			kind: 'internal',
			event: 'openSettings',
			payload: 'appearance',
		})
	})

	it('never opens a web address', () => {
		expect(instructionLink({ text: 'x', link: 'https://example.com' })).toBeNull()
		expect(instructionLink({ text: 'x', link: 'http://example.com/a' })).toBeNull()
		expect(instructionLink({ text: 'x', link: '//example.com' })).toBeNull()
	})

	it('ignores a path the app does not know', () => {
		expect(instructionLink({ text: 'x', link: '/nowhere' })).toBeNull()
		expect(instructionLink({ text: 'x', link: '/settings/nope' })).toBeNull()
		expect(instructionLink({ text: 'x', link: 'javascript:alert(1)' })).toBeNull()
	})
})
