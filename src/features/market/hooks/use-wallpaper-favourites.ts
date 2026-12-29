import { useSyncExternalStore } from 'react'
import Analytics from '@/analytics'
import { getFromStorage, setToStorage } from '@/common/storage'
import { sanitizeFavouriteIds, toggleFavouriteId } from '../utils/wallpaper-browser'

const EMPTY: string[] = []
let ids: string[] = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function emit() {
	for (const listener of listeners) listener()
}

function load() {
	if (loaded) return
	loaded = true

	getFromStorage('favoriteWallpapers')
		.then((stored) => {
			ids = sanitizeFavouriteIds(stored)
			emit()
		})
		.catch(() => {
			Analytics.event('wallpaper_favourites_load_failed')
		})
}

function subscribe(listener: () => void) {
	listeners.add(listener)
	load()

	return () => {
		listeners.delete(listener)
	}
}

function toggleFavourite(id: string) {
	const next = toggleFavouriteId(ids, id)
	ids = next
	emit()
	Analytics.event('wallpaper_favourite_toggled', {
		favorite: next.includes(id),
	})
	void setToStorage('favoriteWallpapers', next).catch(() => {
		Analytics.event('wallpaper_favourite_save_failed')
	})
}

export function useWallpaperFavourites() {
	const favourites = useSyncExternalStore(subscribe, () => ids)
	return { favourites, toggleFavourite }
}
