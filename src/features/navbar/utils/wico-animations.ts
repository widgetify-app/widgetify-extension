interface WicoAnimation {
	name: 'snowballs' | 'ski'
	frames: number
	frameMs: number
}

export const WICO_ANIMATIONS: WicoAnimation[] = [
	{ name: 'snowballs', frames: 24, frameMs: 100 },
	{ name: 'ski', frames: 26, frameMs: 90 },
]
