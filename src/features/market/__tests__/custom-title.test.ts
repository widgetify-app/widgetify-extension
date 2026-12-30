import { describe, expect, it } from 'bun:test'
import { MarketItemType } from '@/services/market/market.interface'
import {
	findCustomBrowserTitle,
	isCustomBrowserTitleItem,
	normalizeCustomTitle,
} from '../utils/custom-title'

describe('normalizeCustomTitle', () => {
	it('trims and collapses spaces and newlines into one space', () => {
		expect(normalizeCustomTitle('  hello   world  ', 60)).toBe('hello world')
		expect(normalizeCustomTitle('line one\nline two', 60)).toBe('line one line two')
		expect(normalizeCustomTitle('a\t\tb', 60)).toBe('a b')
	})

	it('drops control characters', () => {
		expect(normalizeCustomTitle('a\u0000b\u001fc', 60)).toBe('a b c')
	})

	it('cuts to the max length and trims the cut edge', () => {
		expect(normalizeCustomTitle('abcdef', 3)).toBe('abc')
		expect(normalizeCustomTitle('ab cdef', 3)).toBe('ab')
	})

	it('returns an empty string for blank input', () => {
		expect(normalizeCustomTitle('   \n\t ', 60)).toBe('')
		expect(normalizeCustomTitle('', 60)).toBe('')
	})
})

describe('custom browser title ownership', () => {
	const title = (id: string, extra: Record<string, unknown> = {}) => ({
		id,
		type: MarketItemType.BROWSER_TITLE,
		value: id,
		...extra,
	})

	it('marks only items with meta.custom true as custom titles', () => {
		expect(isCustomBrowserTitleItem(title('a', { meta: { custom: true } }))).toBe(
			true
		)
		expect(isCustomBrowserTitleItem(title('b', { meta: { custom: false } }))).toBe(
			false
		)
		expect(isCustomBrowserTitleItem(title('c'))).toBe(false)
	})

	it('finds the owned custom title among inventory titles', () => {
		const custom = title('mine', { meta: { custom: true } })
		expect(
			findCustomBrowserTitle({
				fonts: [],
				themes: [],
				pagination: { totalPages: 1, total: 2 },
				browser_titles: [title('ready'), custom],
			})
		).toEqual(custom)
	})

	it('returns undefined when inventory is missing or has no custom title', () => {
		expect(findCustomBrowserTitle(undefined)).toBeUndefined()
		expect(
			findCustomBrowserTitle({
				fonts: [],
				themes: [],
				pagination: { totalPages: 0, total: 0 },
				browser_titles: [],
			})
		).toBeUndefined()
	})
})
