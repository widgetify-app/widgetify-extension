// Network-first: try the network, fall back to cache when offline/slow.
export const NETWORK_FIRST_API_PATHS = [
	'/date/events',
	'/news/rss',
	'/extension/searchbox',
]

// Stale-while-revalidate: return the cached response instantly, refresh in the background.
export const SWR_API_PATHS = ['/searchbox', '/currencies', '/weather', '/contents']

export const NEVER_CACHE_API_PATHS = ['/searchbox/suggest-search', '/date/now']

export const CDN_NO_CACHE_PREFIXES = ['/wallpapers/', '/avatars/']

export function asksForFreshCopy(request: Pick<Request, 'cache'>): boolean {
	return request.cache === 'reload'
}

const WALLPAPER_ORIGIN = 'https://cdn.widgetapp.ir'

export function isWallpaperRequest(url: URL, activeUrls: ReadonlySet<string>): boolean {
	if (activeUrls.has(url.href)) return true
	return url.origin === WALLPAPER_ORIGIN && url.pathname.includes('/wallpapers/')
}
