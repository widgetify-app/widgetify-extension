import { describe, expect, it } from 'bun:test'
import { drawWicoNote } from '../utils/draw-wico-note'

const SPOT = {
	viewportWidth: 1280,
	wicoRight: 40,
	wicoBottom: 80,
	besideCard: false,
}

const originalDocument = globalThis.document

function createFakeCanvas() {
	let getImageDataCalls = 0
	const ctx = {
		font: '',
		fillStyle: '',
		textAlign: 'left',
		textBaseline: 'alphabetic',
		direction: 'ltr',
		measureText: (text: string) => ({ width: text.length * 8 }),
		fillText: () => {},
		fillRect: () => {},
		drawImage: () => {},
		getImageData: (_x: number, _y: number, width: number, height: number) => {
			getImageDataCalls += 1
			if (width <= 0 || height <= 0) {
				throw new Error('IndexSizeError')
			}
			return { data: new Uint8ClampedArray(width * height * 4) }
		},
		putImageData: () => {},
	}

	const canvas = {
		width: 100,
		height: 50,
		style: {
			width: '100px',
			height: '50px',
			right: '0px',
		},
		getContext: () => ctx,
	}

	return {
		canvas: canvas as unknown as HTMLCanvasElement,
		getImageDataCalls: () => getImageDataCalls,
	}
}

function withFakeDocument(run: () => void) {
	const offscreen = createFakeCanvas()
	globalThis.document = {
		createElement: () => offscreen.canvas,
	} as unknown as Document

	try {
		run()
	} finally {
		globalThis.document = originalDocument
	}

	return offscreen
}

describe('drawWicoNote', () => {
	it('clears the canvas without calling getImageData when titles are empty', () => {
		const target = createFakeCanvas()

		const offscreen = withFakeDocument(() => {
			drawWicoNote(target.canvas, [], '14px Vazirmatn', SPOT)
		})

		expect(target.canvas.width).toBe(0)
		expect(target.canvas.height).toBe(0)
		expect(target.canvas.style.width).toBe('0px')
		expect(target.canvas.style.height).toBe('0px')
		expect(offscreen.getImageDataCalls()).toBe(0)
		expect(target.getImageDataCalls()).toBe(0)
	})

	it('clears the canvas when titles contain only whitespace', () => {
		const target = createFakeCanvas()

		const offscreen = withFakeDocument(() => {
			drawWicoNote(target.canvas, ['   ', '\t'], '14px Vazirmatn', SPOT)
		})

		expect(target.canvas.width).toBe(0)
		expect(target.canvas.height).toBe(0)
		expect(target.canvas.style.width).toBe('0px')
		expect(target.canvas.style.height).toBe('0px')
		expect(offscreen.getImageDataCalls()).toBe(0)
		expect(target.getImageDataCalls()).toBe(0)
	})

	it('draws normally when a non-empty title is provided', () => {
		const target = createFakeCanvas()

		const offscreen = withFakeDocument(() => {
			drawWicoNote(target.canvas, ['سلام'], '14px Vazirmatn', SPOT)
		})

		expect(target.canvas.width).toBeGreaterThan(0)
		expect(target.canvas.height).toBeGreaterThan(0)
		expect(offscreen.getImageDataCalls()).toBe(1)
	})
})
