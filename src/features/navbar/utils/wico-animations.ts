interface WicoAnimation {
	name: 'snowballs' | 'ski' | 'hello' | 'dance'
	frames: number
	frameMs: number
	order: number[]
}

const inOrder = (frames: number) => Array.from({ length: frames }, (_, index) => index)

const WINTER: WicoAnimation[] = [
	{ name: 'snowballs', frames: 24, frameMs: 100, order: inOrder(24) },
	{ name: 'ski', frames: 26, frameMs: 90, order: inOrder(26) },
]

const ORDINARY: WicoAnimation[] = [
	{
		name: 'hello',
		frames: 6,
		frameMs: 180,
		order: [0, 0, 1, 1, 0, 0, 2, 0, 0, 1, 1, 3, 3, 3, 0, 0, 4, 5, 4, 5, 4, 5, 0, 2],
	},
	{
		name: 'dance',
		frames: 5,
		frameMs: 200,
		order: [0, 1, 2, 1, 0, 1, 2, 3, 4, 3],
	},
]

export function wicoAnimations(isChristmas: boolean): WicoAnimation[] {
	return isChristmas ? WINTER : ORDINARY
}
