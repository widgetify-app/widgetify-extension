import type { Wallpaper } from '@/common/types/wallpaper.interface'

const ZWNJ = /\u200c/g
const SPACES = /\s+/g

export function normalizeSearchText(text: string): string {
	return text
		.replace(ZWNJ, '')
		.replace(/ي/g, 'ی')
		.replace(/ك/g, 'ک')
		.toLowerCase()
		.replace(SPACES, ' ')
		.trim()
}

export function matchesWallpaperSearch(
	wallpaper: Pick<Wallpaper, 'name'>,
	query: string
): boolean {
	const needle = normalizeSearchText(query)
	if (!needle) return true

	const name = wallpaper.name && wallpaper.name !== '-' ? wallpaper.name : ''
	return normalizeSearchText(name).includes(needle)
}

export function isFavourite(ids: string[], id: string): boolean {
	return ids.includes(id)
}

export function toggleFavouriteId(ids: string[], id: string): string[] {
	return isFavourite(ids, id) ? ids.filter((item) => item !== id) : [...ids, id]
}

export function sanitizeFavouriteIds(value: unknown): string[] {
	if (!Array.isArray(value)) return []

	const ids = value.filter(
		(id): id is string => typeof id === 'string' && id.length > 0
	)
	return [...new Set(ids)]
}
