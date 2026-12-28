const CORS_VIDEO_ORIGIN = 'https://cdn.widgetapp.ir/'

export function videoCrossOrigin(src: string): 'anonymous' | null {
	return src.startsWith(CORS_VIDEO_ORIGIN) ? 'anonymous' : null
}
