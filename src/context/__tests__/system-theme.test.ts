import { describe, expect, it } from 'bun:test'
import { AUTO_THEME, resolveTheme } from '../utils/system-theme'

describe('resolveTheme', () => {
	it('follows a dark system when the choice is auto', () => {
		expect(resolveTheme(AUTO_THEME, true)).toBe('dark')
	})

	it('follows a light system when the choice is auto', () => {
		expect(resolveTheme(AUTO_THEME, false)).toBe('light')
	})

	it('keeps a chosen theme whatever the system prefers', () => {
		expect(resolveTheme('glass', true)).toBe('glass')
		expect(resolveTheme('light', true)).toBe('light')
		expect(resolveTheme('dark', false)).toBe('dark')
	})

	it('keeps a remote theme name as it is', () => {
		expect(resolveTheme('sunset', true)).toBe('sunset')
	})
})
