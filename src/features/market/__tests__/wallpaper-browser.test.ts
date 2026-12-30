import { describe, expect, it } from 'bun:test'
import {
	isFavourite,
	matchesWallpaperSearch,
	normalizeSearchText,
	sanitizeFavouriteIds,
	toggleFavouriteId,
} from '../utils/wallpaper-browser'

describe('normalizeSearchText', () => {
	it('trims, lowercases and collapses spaces', () => {
		expect(normalizeSearchText('  Hello   World  ')).toBe('hello world')
	})

	it('normalizes Persian and Arabic yeh and kaf', () => {
		expect(normalizeSearchText('ياسمين')).toBe('یاسمین')
		expect(normalizeSearchText('كوه')).toBe('کوه')
	})

	it('drops ZWNJ so می‌شود matches میشود', () => {
		expect(normalizeSearchText('می‌شود')).toBe(normalizeSearchText('میشود'))
	})

	it('returns an empty string for blank input', () => {
		expect(normalizeSearchText('   ')).toBe('')
	})
})

describe('matchesWallpaperSearch', () => {
	it('matches a substring of the name', () => {
		expect(matchesWallpaperSearch({ name: 'Mountain Sunset' }, 'mountain')).toBe(true)
		expect(matchesWallpaperSearch({ name: 'Ocean Wave' }, 'mountain')).toBe(false)
	})

	it('matches across yeh, kaf and ZWNJ variants', () => {
		expect(matchesWallpaperSearch({ name: 'می‌شود' }, 'میشود')).toBe(true)
		expect(matchesWallpaperSearch({ name: 'كوه' }, 'کوه')).toBe(true)
	})

	it('treats an empty query as matching everything', () => {
		expect(matchesWallpaperSearch({ name: 'Ocean Wave' }, '   ')).toBe(true)
	})

	it('does not match unnamed wallpapers against a real query', () => {
		expect(matchesWallpaperSearch({ name: '-' }, 'mountain')).toBe(false)
		expect(matchesWallpaperSearch({ name: '' }, 'mountain')).toBe(false)
	})
})

describe('toggleFavouriteId', () => {
	it('adds an id at the end without duplicating', () => {
		expect(toggleFavouriteId(['a', 'b'], 'c')).toEqual(['a', 'b', 'c'])
		expect(toggleFavouriteId(['a', 'b'], 'a')).toEqual(['b'])
	})

	it('keeps the order of the remaining ids when removing', () => {
		expect(toggleFavouriteId(['a', 'b', 'c'], 'b')).toEqual(['a', 'c'])
	})

	it('does not mutate the input array', () => {
		const ids = ['a']
		toggleFavouriteId(ids, 'b')
		expect(ids).toEqual(['a'])
	})

	it('checks membership with isFavourite', () => {
		expect(isFavourite(['a', 'b'], 'b')).toBe(true)
		expect(isFavourite(['a', 'b'], 'c')).toBe(false)
		expect(isFavourite([], 'a')).toBe(false)
	})
})

describe('sanitizeFavouriteIds', () => {
	it('returns an empty list for non-array payloads', () => {
		expect(sanitizeFavouriteIds(null)).toEqual([])
		expect(sanitizeFavouriteIds('a')).toEqual([])
		expect(sanitizeFavouriteIds({ a: 1 })).toEqual([])
	})

	it('drops non-string and empty entries and removes duplicates', () => {
		expect(sanitizeFavouriteIds(['a', 1, '', null, 'b', 'a'])).toEqual(['a', 'b'])
	})
})
