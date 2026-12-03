import { describe, expect, it } from 'bun:test'
import { getBlurModeToggleAction } from '../utils/blur-mode'

describe('blur mode confirmation', () => {
	it('asks before the first activation and again after cancelling', () => {
		expect(getBlurModeToggleAction(false, null)).toBe('confirm')
		expect(getBlurModeToggleAction(false, null)).toBe('confirm')
	})

	it('skips confirmation after acceptance, including a new tab', () => {
		expect(getBlurModeToggleAction(false, true)).toBe('enable')
		expect(getBlurModeToggleAction(true, true)).toBe('disable')
		expect(getBlurModeToggleAction(false, true)).toBe('enable')
	})

	it('does not treat missing or malformed saved values as acceptance', () => {
		for (const value of [undefined, false, 'true', 1, {}, []]) {
			expect(getBlurModeToggleAction(false, value)).toBe('confirm')
		}
	})

	it('always allows disabling without confirmation', () => {
		for (const value of [null, undefined, false, true, 'true']) {
			expect(getBlurModeToggleAction(true, value)).toBe('disable')
		}
	})
})
