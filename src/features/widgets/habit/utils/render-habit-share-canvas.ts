import { type MessageKey, t } from '@/common/i18n'
import { drawRoundedRect, mixColor } from '@/features/widgets/utils/canvas'
import {
	drawShareFooter,
	drawShareText,
	fillShareBackground,
	loadShareFonts,
	prepareShareCanvas,
	readableInk,
	SHARE_DARK_INK,
	shareFont,
	SHARE_LIGHT_INK,
	toPersianDigits,
} from '@/features/widgets/utils/share-card'
import { DEFAULT_HABIT_COLOR } from '../constants'
import { type HabitNickname, type HabitShareData, habitNickname } from './habit-share'

const NIGHT = '#0f0f14'
const TILE = '#1c1c24'
const PAPER = '#f4f4f0'
const RIGHT = 408
const LEFT = 24
const WIDTH = RIGHT - LEFT
const GAP = 12
const RADIUS = 18
const HEADER = {
	icon: 48,
	iconTop: 4,
	iconRadius: 14,
	emoji: 26,
	textRight: RIGHT - 60,
	titleY: 16,
	titleSize: 30,
	titleMinSize: 20,
	subY: 45,
	handleY: 14,
	pillHeight: 20,
	pillPadding: 10,
	pillGap: 16,
}
const HERO = { top: 68, height: 168, width: 232, paperWidth: 140 }
const SMALL = { top: 248, height: 76, width: 120 }
const STRIP = { top: 336, height: 88, cell: 19, columnGap: 3, rowGap: 4, perRow: 16 }
const NICK = { top: 436, height: 44 }
const FOOTER_CENTER_Y = 502
const DEFAULT_EMOJI = '🎯'
const EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'
const LAST_DAYS = { count: 7, size: 15, gap: 5 }
const MUTED = 0.6
const LEVEL_SHARE = [0, 0.2, 0.4, 0.67, 1]
const EMPTY_CELL = 0.12
const NICK_WASH = 0.88
const NICK_EDGE = 0.55

const NICKNAMES: Record<HabitNickname, MessageKey> = {
	justStarted: 'widgets.habit.share.canvas.nickname.justStarted',
	nonStop: 'widgets.habit.share.canvas.nickname.nonStop',
	marathon: 'widgets.habit.share.canvas.nickname.marathon',
	steady: 'widgets.habit.share.canvas.nickname.steady',
	hardWorking: 'widgets.habit.share.canvas.nickname.hardWorking',
	persistent: 'widgets.habit.share.canvas.nickname.persistent',
	sometimes: 'widgets.habit.share.canvas.nickname.sometimes',
	warmingUp: 'widgets.habit.share.canvas.nickname.warmingUp',
}

interface RenderHabitShareCanvasOptions {
	color: string | undefined
	data: HabitShareData
	title: string
	emoji: string | null | undefined
	handle: string | null | undefined
}

function fitTitle(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
	let size = HEADER.titleSize
	const fits = (value: string) => {
		ctx.font = shareFont(900, size)
		return ctx.measureText(value).width <= maxWidth
	}

	while (size > HEADER.titleMinSize && !fits(text)) size -= 1
	if (fits(text)) return { text, size }

	let shown = text
	while (shown.length > 1 && !fits(`${shown}…`)) shown = shown.slice(0, -1)

	return { text: `${shown}…`, size }
}

function drawHeader(
	ctx: CanvasRenderingContext2D,
	options: RenderHabitShareCanvasOptions,
	accent: string
) {
	const { data } = options
	const iconLeft = RIGHT - HEADER.icon
	const doneKey: MessageKey = data.isCurrentMonth
		? 'widgets.habit.share.canvas.pill'
		: 'widgets.habit.share.canvas.pillPast'
	const pillText = t(doneKey, {
		done: toPersianDigits(data.doneThisMonth),
		total: toPersianDigits(data.isCurrentMonth ? data.daysSoFar : data.month.length),
	})

	ctx.fillStyle = mixColor(accent, NIGHT, 0.7)
	drawRoundedRect(
		ctx,
		iconLeft,
		HEADER.iconTop,
		HEADER.icon,
		HEADER.icon,
		HEADER.iconRadius
	)
	ctx.fill()

	ctx.font = `${HEADER.emoji}px ${EMOJI_FONT}`
	ctx.textAlign = 'center'
	ctx.textBaseline = 'middle'
	ctx.fillText(
		options.emoji || DEFAULT_EMOJI,
		iconLeft + HEADER.icon / 2,
		HEADER.iconTop + HEADER.icon / 2 + 1
	)

	ctx.font = shareFont(800, 11)
	const pillWidth = ctx.measureText(pillText).width + HEADER.pillPadding * 2
	const pillCenterY = options.handle ? HEADER.handleY + 22 : HEADER.titleY + 10

	if (options.handle) {
		ctx.save()
		ctx.direction = 'ltr'
		ctx.globalAlpha = MUTED
		drawShareText(ctx, `@${options.handle}`, LEFT, HEADER.handleY, {
			weight: 700,
			size: 12,
			color: SHARE_LIGHT_INK,
			align: 'left',
		})
		ctx.restore()
	}

	ctx.fillStyle = SHARE_LIGHT_INK
	drawRoundedRect(
		ctx,
		LEFT,
		pillCenterY - HEADER.pillHeight / 2,
		pillWidth,
		HEADER.pillHeight,
		HEADER.pillHeight / 2
	)
	ctx.fill()
	drawShareText(ctx, pillText, LEFT + pillWidth / 2, pillCenterY + 1, {
		weight: 800,
		size: 11,
		color: SHARE_DARK_INK,
		align: 'center',
	})

	const title = fitTitle(
		ctx,
		options.title,
		HEADER.textRight - LEFT - pillWidth - HEADER.pillGap
	)
	drawShareText(ctx, title.text, HEADER.textRight, HEADER.titleY, {
		weight: 900,
		size: title.size,
		color: SHARE_LIGHT_INK,
		align: 'right',
	})

	ctx.save()
	ctx.globalAlpha = 0.85
	drawShareText(ctx, data.monthLabel, HEADER.textRight, HEADER.subY, {
		weight: 800,
		size: 15,
		color: SHARE_LIGHT_INK,
		align: 'right',
	})
	ctx.restore()
}

function accentText(accent: string) {
	return readableInk(accent) === SHARE_LIGHT_INK
		? mixColor(accent, SHARE_LIGHT_INK, 0.35)
		: accent
}

function fillTile(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	color: string
) {
	ctx.fillStyle = color
	drawRoundedRect(ctx, x, y, width, height, RADIUS)
	ctx.fill()
}

function drawMuted(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	align: CanvasTextAlign
) {
	ctx.save()
	ctx.globalAlpha = MUTED
	drawShareText(ctx, text, x, y, {
		weight: 800,
		size: 11,
		color: SHARE_LIGHT_INK,
		align,
	})
	ctx.restore()
}

function drawStreakTile(
	ctx: CanvasRenderingContext2D,
	data: HabitShareData,
	accent: string
) {
	const x = RIGHT - HERO.width
	const top = HERO.top
	const ink = readableInk(accent)
	const textRight = RIGHT - 16
	const isEmpty = data.doneThisMonth === 0 && data.isCurrentMonth
	const label: MessageKey = data.isCurrentMonth
		? 'widgets.habit.share.canvas.streak'
		: 'widgets.habit.share.canvas.streakPast'
	const line: MessageKey = isEmpty
		? 'widgets.habit.share.canvas.startToday'
		: 'widgets.habit.share.canvas.streakLine'

	fillTile(ctx, x, top, HERO.width, HERO.height, accent)

	drawShareText(ctx, t(label), textRight, top + 22, {
		weight: 800,
		size: 13,
		color: ink,
		align: 'right',
	})

	drawShareText(ctx, toPersianDigits(data.streak), textRight, top + 78, {
		weight: 900,
		size: 80,
		color: ink,
		align: 'right',
	})

	drawShareText(ctx, t(line), textRight, top + 126, {
		weight: 700,
		size: 14,
		color: ink,
		align: 'right',
	})

	const shown = data.month.slice(0, data.daysSoFar).slice(-LAST_DAYS.count)
	const squareTop = top + HERO.height - 14 - LAST_DAYS.size

	shown.forEach((state, index) => {
		ctx.save()
		ctx.globalAlpha = state === 'done' ? 1 : 0.25
		ctx.fillStyle = ink
		drawRoundedRect(
			ctx,
			textRight - LAST_DAYS.size - index * (LAST_DAYS.size + LAST_DAYS.gap),
			squareTop,
			LAST_DAYS.size,
			LAST_DAYS.size,
			4
		)
		ctx.fill()
		ctx.restore()
	})
}

function drawDoneTile(ctx: CanvasRenderingContext2D, data: HabitShareData) {
	const x = LEFT
	const top = HERO.top
	const textRight = x + HERO.paperWidth - 16
	const ink = SHARE_DARK_INK

	fillTile(ctx, x, top, HERO.paperWidth, HERO.height, PAPER)

	drawShareText(ctx, t('widgets.habit.share.canvas.doneTitle'), textRight, top + 22, {
		weight: 800,
		size: 13,
		color: ink,
		align: 'right',
	})

	drawShareText(ctx, toPersianDigits(data.doneThisMonth), textRight, top + 84, {
		weight: 900,
		size: 64,
		color: ink,
		align: 'right',
	})

	drawShareText(
		ctx,
		t('widgets.habit.share.canvas.doneOf', {
			total: toPersianDigits(data.daysSoFar),
		}),
		textRight,
		top + HERO.height - 22,
		{ weight: 700, size: 13, color: ink, align: 'right' }
	)
}

function drawSmallTiles(
	ctx: CanvasRenderingContext2D,
	data: HabitShareData,
	accent: string
) {
	const percent =
		data.daysSoFar > 0 ? Math.round((data.doneThisMonth / data.daysSoFar) * 100) : 0
	const numberColor = accentText(accent)

	const tiles: [MessageKey, string][] = [
		[
			'widgets.habit.share.canvas.best',
			t('widgets.canvas.shareDays', { count: toPersianDigits(data.bestStreak) }),
		],
		[
			'widgets.habit.share.canvas.percent',
			t('widgets.canvas.sharePercent', { value: toPersianDigits(percent) }),
		],
		data.goldenDay
			? ['widgets.habit.share.canvas.golden', data.goldenDay]
			: [
					'widgets.habit.share.canvas.openDays',
					toPersianDigits(data.daysSoFar - data.doneThisMonth),
				],
	]

	tiles.forEach(([label, value], index) => {
		const x = RIGHT - SMALL.width - index * (SMALL.width + GAP)
		const textRight = x + SMALL.width - 14

		fillTile(ctx, x, SMALL.top, SMALL.width, SMALL.height, TILE)
		drawMuted(ctx, t(label), textRight, SMALL.top + 17, 'right')
		drawShareText(ctx, value, textRight, SMALL.top + 52, {
			weight: 900,
			size: 28,
			color: numberColor,
			align: 'right',
		})
	})
}

function drawStrip(ctx: CanvasRenderingContext2D, data: HabitShareData, accent: string) {
	const top = STRIP.top
	const cellsTop = top + STRIP.height - 12 - (STRIP.cell * 2 + STRIP.rowGap)
	const cellsRight = RIGHT - 16

	fillTile(ctx, LEFT, top, WIDTH, STRIP.height, TILE)
	drawMuted(ctx, data.monthLabel, cellsRight, top + 19, 'right')
	drawMuted(ctx, t('widgets.habit.share.canvas.eachDay'), LEFT + 16, top + 19, 'left')

	data.month.forEach((state, index) => {
		const column = index % STRIP.perRow
		const row = Math.floor(index / STRIP.perRow)
		const x = cellsRight - STRIP.cell - column * (STRIP.cell + STRIP.columnGap)
		const y = cellsTop + row * (STRIP.cell + STRIP.rowGap)

		ctx.save()

		if (state === 'future') {
			ctx.globalAlpha = 0.16
			ctx.strokeStyle = SHARE_LIGHT_INK
			ctx.lineWidth = 1.5
			drawRoundedRect(
				ctx,
				x + 0.75,
				y + 0.75,
				STRIP.cell - 1.5,
				STRIP.cell - 1.5,
				5
			)
			ctx.stroke()
		} else if (data.levels[index] > 0) {
			ctx.fillStyle = mixColor(TILE, accent, LEVEL_SHARE[data.levels[index]])
			drawRoundedRect(ctx, x, y, STRIP.cell, STRIP.cell, 5)
			ctx.fill()
		} else {
			ctx.fillStyle = SHARE_LIGHT_INK
			ctx.globalAlpha = EMPTY_CELL
			drawRoundedRect(ctx, x, y, STRIP.cell, STRIP.cell, 5)
			ctx.fill()
		}

		ctx.restore()
	})
}

function drawNickname(
	ctx: CanvasRenderingContext2D,
	nickname: HabitNickname,
	accent: string
) {
	const centerY = NICK.top + NICK.height / 2

	ctx.fillStyle = mixColor(accent, NIGHT, NICK_WASH)
	ctx.strokeStyle = mixColor(accent, NIGHT, NICK_EDGE)
	ctx.lineWidth = 1
	drawRoundedRect(ctx, LEFT + 0.5, NICK.top + 0.5, WIDTH - 1, NICK.height - 1, 16)
	ctx.fill()
	ctx.stroke()

	drawMuted(
		ctx,
		t('widgets.habit.share.canvas.nicknameLabel'),
		RIGHT - 16,
		centerY,
		'right'
	)
	drawShareText(ctx, t(NICKNAMES[nickname]), LEFT + 16, centerY, {
		weight: 900,
		size: 20,
		color: accentText(accent),
		align: 'left',
	})
}

export async function renderHabitShareCanvas(
	canvas: HTMLCanvasElement,
	options: RenderHabitShareCanvasOptions
) {
	const ctx = prepareShareCanvas(canvas)

	if (!ctx) throw new Error('Canvas is unavailable')

	const accent = options.color || DEFAULT_HABIT_COLOR
	const { data } = options
	const nickname = habitNickname(data)

	await loadShareFonts()

	fillShareBackground(ctx, NIGHT)
	drawHeader(ctx, options, accent)
	drawStreakTile(ctx, data, accent)
	drawDoneTile(ctx, data)
	drawSmallTiles(ctx, data, accent)
	drawStrip(ctx, data, accent)
	if (nickname) drawNickname(ctx, nickname, accent)
	await drawShareFooter(ctx, FOOTER_CENTER_Y)
}
