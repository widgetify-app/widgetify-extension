import { type NoteSpot, noteMaxWidth, notePlace } from './wico-place'
import { wrapWords } from './wrap-words'

const PAPER = '#ffffff'
const OUTLINE = '#8d95bd'
const INK = '#262a40'
const PIXEL = 2
const PADDING_X = 10
const PADDING_Y = 6
const LINE_HEIGHT = 20
const TAIL_HEIGHT = 3 * PIXEL
const SOLID_ALPHA = 110

function fillSteppedBox(
	ctx: CanvasRenderingContext2D,
	inset: number,
	width: number,
	height: number,
	color: string
) {
	const w = width - 2 * inset
	const h = height - 2 * inset

	ctx.fillStyle = color
	for (const step of [0, 1, 2]) {
		const cutX = (2 - step) * PIXEL
		const cutY = step * PIXEL

		ctx.fillRect(inset + cutX, inset + cutY, w - 2 * cutX, h - 2 * cutY)
	}
}

function fillTail(ctx: CanvasRenderingContext2D, center: number, top: number) {
	for (const step of [0, 1, 2]) {
		const half = (3 - step) * PIXEL

		ctx.fillStyle = OUTLINE
		ctx.fillRect(center - half, top + step * PIXEL, 2 * half, PIXEL)
		ctx.fillStyle = PAPER
		ctx.fillRect(
			center - half + PIXEL,
			top + (step - 1) * PIXEL,
			2 * (half - PIXEL),
			2 * PIXEL
		)
	}
}

function hardenEdges(ctx: CanvasRenderingContext2D, width: number, height: number) {
	const image = ctx.getImageData(0, 0, width, height)

	for (let alpha = 3; alpha < image.data.length; alpha += 4) {
		image.data[alpha] = image.data[alpha] > SOLID_ALPHA ? 255 : 0
	}

	ctx.putImageData(image, 0, 0)
}

export function drawWicoNote(
	canvas: HTMLCanvasElement,
	titles: string[],
	font: string,
	spot: NoteSpot
) {
	const text = document.createElement('canvas')
	const textCtx = text.getContext('2d', { willReadFrequently: true })
	const ctx = canvas.getContext('2d')

	if (!ctx || !textCtx) return

	textCtx.font = font
	const measure = (line: string) => textCtx.measureText(line).width
	const room = noteMaxWidth(spot) - 2 * PADDING_X
	const lines = titles.flatMap((title) => wrapWords(title, room, measure))

	if (lines.length === 0) {
		canvas.width = 0
		canvas.height = 0
		canvas.style.width = '0px'
		canvas.style.height = '0px'
		return
	}

	const width = Math.ceil(Math.max(...lines.map(measure))) + 2 * PADDING_X
	const height = lines.length * LINE_HEIGHT + 2 * PADDING_Y
	const { right, tailFromRight } = notePlace(spot, width)

	text.width = width
	text.height = height
	textCtx.font = font
	textCtx.fillStyle = INK
	textCtx.textAlign = 'center'
	textCtx.textBaseline = 'middle'
	textCtx.direction = 'rtl'
	lines.forEach((line, index) => {
		textCtx.fillText(
			line,
			Math.round(width / 2),
			PADDING_Y + (index + 0.5) * LINE_HEIGHT
		)
	})
	hardenEdges(textCtx, width, height)

	canvas.width = width
	canvas.height = height + TAIL_HEIGHT
	canvas.style.width = `${width}px`
	canvas.style.height = `${height + TAIL_HEIGHT}px`
	canvas.style.right = `${right}px`

	fillSteppedBox(ctx, 0, width, height, OUTLINE)
	fillSteppedBox(ctx, PIXEL, width, height, PAPER)
	fillTail(ctx, Math.round(width - tailFromRight), height)
	ctx.drawImage(text, 0, 0)
}
