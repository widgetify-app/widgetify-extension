const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]']

function isAllowedOrigin(url: URL): boolean {
	if (url.protocol === 'https:') return true

	return url.protocol === 'http:' && LOOPBACK_HOSTS.includes(url.hostname)
}

interface MiniAppUrlInput {
	launchUrl: string
	theme: string
	fontFamily: string
}

export function buildMiniAppUrl({
	launchUrl,
	theme,
	fontFamily,
}: MiniAppUrlInput): string | null {
	if (typeof launchUrl !== 'string') return null

	const trimmed = launchUrl.trim()
	if (!trimmed) return null

	let urlObj: URL
	try {
		urlObj = new URL(trimmed)
	} catch {
		return null
	}

	if (!isAllowedOrigin(urlObj) || urlObj.username || urlObj.password) {
		return null
	}

	urlObj.searchParams.set('theme', theme)
	urlObj.searchParams.set('font', fontFamily)
	urlObj.searchParams.set('referrer', 'EXTENSION')
	urlObj.searchParams.set('client', 'EXTENSION')

	return urlObj.toString()
}
