import logoImage from '@/assets/images/share/logo.webp'
import { t } from '@/common/i18n'
import { drawRoundedRect, mixColor } from './canvas'

export const SHARE_LIGHT_INK = '#ffffff'
export const SHARE_DARK_INK = '#111114'
const SHARE_NIGHT = '#0e0e12'

const HOLO_STOPS: [number, string][] = [
	[0, '#ffd36b'],
	[0.35, '#b6f0ff'],
	[0.65, '#8d7bff'],
	[1, '#9be7c4'],
]

const persianNumber = new Intl.NumberFormat('fa-IR', { useGrouping: false })

export function toPersianDigits(value: number): string {
	return persianNumber.format(value)
}

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image()

		image.crossOrigin = 'anonymous'
		image.onload = () => resolve(image)
		image.onerror = () => reject(new Error('Could not load share artwork'))
		image.src = src
	})
}

const SHARE_WIDTH = 432
const STORY_HEIGHT = 768
const CONTENT_TOP = 96
export const SHARE_CENTER_X = SHARE_WIDTH / 2

const OUTPUT_SCALE = 2.5
const SHARE_FAMILY = 'Widgetify Share Liana'
const FONT_STACK = `"${SHARE_FAMILY}", Vazir, Tahoma, Arial, sans-serif`
const LIANA_URL = 'https://cdn.widgetapp.ir/fonts/liana/Liana-{name}.woff2'
const LIANA_WEIGHTS: [number, string][] = [
	[400, 'Regular'],
	[500, 'Medium'],
	[700, 'Bold'],
	[800, 'ExtraBold'],
	[900, 'Black'],
]
let lianaFaces: Promise<unknown> | null = null
const POSTER_GLOW = { centerY: 134, radius: 560 }
const TITLE = { centerY: 22, size: 34 }
const FOOTER = { centerY: 522, edge: 24, logo: 20, gap: 8, size: 13 }
const SHARE_URL = 'widgetify.ir'
const RANK = { gap: 12, rankSize: 17, valueSize: 22, labelSize: 14 }

export function shareFont(weight: number, size: number): string {
	return `${weight} ${size}px ${FONT_STACK}`
}

function loadLiana() {
	return Promise.all(
		LIANA_WEIGHTS.map(async ([weight, name]) => {
			const face = new FontFace(
				SHARE_FAMILY,
				`url(${LIANA_URL.replace('{name}', name)}) format("woff2")`,
				{ weight: String(weight) }
			)

			document.fonts.add(await face.load())
		})
	)
}

export async function loadShareFonts() {
	lianaFaces ??= loadLiana().catch(() => {
		lianaFaces = null
	})
	await lianaFaces
	await Promise.all(
		LIANA_WEIGHTS.map(([weight]) =>
			document.fonts.load(shareFont(weight, 16)).catch(() => [])
		)
	)
}

export function prepareShareCanvas(
	canvas: HTMLCanvasElement
): CanvasRenderingContext2D | null {
	const ctx = canvas.getContext('2d')

	if (!ctx) return null

	canvas.width = SHARE_WIDTH * OUTPUT_SCALE
	canvas.height = STORY_HEIGHT * OUTPUT_SCALE
	ctx.scale(OUTPUT_SCALE, OUTPUT_SCALE)
	ctx.translate(0, CONTENT_TOP)
	ctx.direction = 'rtl'

	return ctx
}

function deviceScale(ctx: CanvasRenderingContext2D): number {
	return ctx.getTransform().a
}

export function drawShareText(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	options: { weight: number; size: number; color: string; align: CanvasTextAlign }
) {
	ctx.font = shareFont(options.weight, options.size)
	ctx.fillStyle = options.color
	ctx.textAlign = options.align
	ctx.textBaseline = 'middle'
	ctx.fillText(text, x, y)
}

export function readableInk(color: string): string {
	const value = Number.parseInt(color.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
	const red = (value >> 16) & 255
	const green = (value >> 8) & 255
	const blue = value & 255
	const luminance = (red * 299 + green * 587 + blue * 114) / 1000

	return luminance > 170 ? SHARE_DARK_INK : SHARE_LIGHT_INK
}

export function posterInk(accent: string): string {
	return mixColor(accent, SHARE_LIGHT_INK, 0.72)
}

export function drawPoster(ctx: CanvasRenderingContext2D, accent: string, title: string) {
	const glow = ctx.createRadialGradient(
		SHARE_CENTER_X,
		POSTER_GLOW.centerY,
		0,
		SHARE_CENTER_X,
		POSTER_GLOW.centerY,
		POSTER_GLOW.radius
	)

	glow.addColorStop(0, mixColor(accent, SHARE_NIGHT, 0.45))
	glow.addColorStop(0.55, mixColor(accent, SHARE_NIGHT, 0.8))
	glow.addColorStop(1, SHARE_NIGHT)

	ctx.fillStyle = glow
	ctx.fillRect(0, -CONTENT_TOP, SHARE_WIDTH, STORY_HEIGHT)

	drawShareText(ctx, title, SHARE_CENTER_X, TITLE.centerY, {
		weight: 900,
		size: TITLE.size,
		color: posterInk(accent),
		align: 'center',
	})
}

export interface CollectibleCard {
	centerX: number
	centerY: number
	width: number
	height: number
	radius: number
	edge: number
	angle: number
}

export function drawCollectible(
	ctx: CanvasRenderingContext2D,
	card: CollectibleCard,
	face: [string, string],
	drawFace: (left: number, top: number) => void
) {
	const { width, height, radius, edge } = card
	const left = -width / 2
	const top = -height / 2
	const scale = deviceScale(ctx)

	ctx.save()
	ctx.translate(card.centerX, card.centerY)
	ctx.rotate((card.angle * Math.PI) / 180)

	const holo = ctx.createLinearGradient(left, top, left + width * 0.6, top + height)
	for (const [offset, color] of HOLO_STOPS) holo.addColorStop(offset, color)

	ctx.save()
	ctx.shadowColor = '#00000066'
	ctx.shadowBlur = 24 * scale
	ctx.shadowOffsetY = 12 * scale
	ctx.fillStyle = holo
	drawRoundedRect(ctx, left, top, width, height, radius)
	ctx.fill()
	ctx.restore()

	const shade = ctx.createLinearGradient(0, top, 0, top + height)
	shade.addColorStop(0, face[0])
	shade.addColorStop(1, face[1])

	ctx.fillStyle = shade
	drawRoundedRect(
		ctx,
		left + edge,
		top + edge,
		width - edge * 2,
		height - edge * 2,
		radius - edge
	)
	ctx.fill()

	drawFace(left + edge, top + edge)
	ctx.restore()
}

export function drawSideText(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	centerY: number,
	size: number,
	color: string
) {
	ctx.save()
	ctx.translate(x, centerY)
	ctx.rotate(-Math.PI / 2)
	ctx.globalAlpha = 0.8
	drawShareText(ctx, text, 0, 0, {
		weight: 800,
		size,
		color,
		align: 'center',
	})
	ctx.restore()
}

export function drawDivider(
	ctx: CanvasRenderingContext2D,
	left: number,
	right: number,
	y: number,
	width: number,
	color: string
) {
	ctx.save()
	ctx.globalAlpha = 0.75
	ctx.fillStyle = color
	ctx.fillRect(left, y, right - left, width)
	ctx.restore()
}

interface RankRow {
	rank: number
	value: string
	label: string
}

export function drawRanks(
	ctx: CanvasRenderingContext2D,
	rows: RankRow[],
	top: number,
	step: number,
	color: string
) {
	rows.forEach((row, index) => {
		const centerY = top + index * step
		const rank = toPersianDigits(row.rank)

		ctx.font = shareFont(500, RANK.rankSize)
		const rankWidth = ctx.measureText(rank).width
		ctx.font = shareFont(900, RANK.valueSize)
		const valueWidth = ctx.measureText(row.value).width
		ctx.font = shareFont(700, RANK.labelSize)
		const labelWidth = ctx.measureText(row.label).width

		const total = rankWidth + valueWidth + labelWidth + RANK.gap * 2
		let right = SHARE_CENTER_X + total / 2

		ctx.save()
		ctx.globalAlpha = 0.7
		drawShareText(ctx, rank, right, centerY, {
			weight: 500,
			size: RANK.rankSize,
			color,
			align: 'right',
		})
		ctx.restore()

		right -= rankWidth + RANK.gap
		drawShareText(ctx, row.value, right, centerY, {
			weight: 900,
			size: RANK.valueSize,
			color,
			align: 'right',
		})

		right -= valueWidth + RANK.gap
		ctx.save()
		ctx.globalAlpha = 0.7
		drawShareText(ctx, row.label, right, centerY + 2, {
			weight: 700,
			size: RANK.labelSize,
			color,
			align: 'right',
		})
		ctx.restore()
	})
}

export function fillShareBackground(ctx: CanvasRenderingContext2D, color: string) {
	ctx.fillStyle = color
	ctx.fillRect(0, -CONTENT_TOP, SHARE_WIDTH, STORY_HEIGHT)
}

export async function drawShareFooter(
	ctx: CanvasRenderingContext2D,
	centerY = FOOTER.centerY
) {
	const logo = await loadImage(logoImage)
	const logoLeft = SHARE_WIDTH - FOOTER.edge - FOOTER.logo
	const logoTop = centerY - FOOTER.logo / 2

	ctx.save()
	drawRoundedRect(ctx, logoLeft, logoTop, FOOTER.logo, FOOTER.logo, 6)
	ctx.clip()
	ctx.drawImage(logo, logoLeft, logoTop, FOOTER.logo, FOOTER.logo)
	ctx.restore()

	drawShareText(ctx, t('widgets.canvas.shareBrand'), logoLeft - FOOTER.gap, centerY, {
		weight: 800,
		size: FOOTER.size,
		color: SHARE_LIGHT_INK,
		align: 'right',
	})

	ctx.save()
	ctx.direction = 'ltr'
	ctx.globalAlpha = 0.7
	drawShareText(ctx, SHARE_URL, FOOTER.edge, centerY, {
		weight: 700,
		size: FOOTER.size,
		color: SHARE_LIGHT_INK,
		align: 'left',
	})
	ctx.restore()
}
