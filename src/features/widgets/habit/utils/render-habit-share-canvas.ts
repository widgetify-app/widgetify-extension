import { t } from '@/common/i18n'
import { fitText, mixColor } from '@/features/widgets/utils/canvas'
import {
	type CollectibleCard,
	drawCollectible,
	drawDivider,
	drawPoster,
	drawRanks,
	drawShareFooter,
	drawShareText,
	drawSideText,
	loadShareFonts,
	posterInk,
	prepareShareCanvas,
	type RankRow,
	readableInk,
	SHARE_CENTER_X,
	SHARE_LIGHT_INK,
	shareEmojiFont,
	shareFont,
	toPersianDigits,
} from '@/features/widgets/utils/share-card'
import { DEFAULT_HABIT_COLOR } from '../constants'
import type { HabitShareData } from './habit-share'

const CARD: CollectibleCard = {
	centerX: SHARE_CENTER_X,
	centerY: 221,
	width: 236,
	height: 330,
	radius: 24,
	edge: 3,
	angle: -4,
}
const FACE = { right: 18, left: 34, top: 18 }
const DISC = { radius: 64, ring: 5, emoji: 64 }
const NAME = { fromBottom: 92, largest: 28, smallest: 18 }
const DIVIDER_FROM_BOTTOM = 70
const STAT = { labelFromBottom: 54, valueFromBottom: 32, gap: 96 }
const SIDE = { x: 14, size: 10.5 }
const RANKS = { top: 420, step: 32 }
const DEFAULT_EMOJI = '🎯'

interface RenderHabitShareCanvasOptions {
	title: string
	emoji: string | null
	color: string | undefined
	data: HabitShareData
}

function fittingNameSize(ctx: CanvasRenderingContext2D, name: string, width: number) {
	let size = NAME.largest

	ctx.font = shareFont(900, size)

	while (size > NAME.smallest && ctx.measureText(name).width > width) {
		size -= 1
		ctx.font = shareFont(900, size)
	}

	return size
}

function drawStat(
	ctx: CanvasRenderingContext2D,
	label: string,
	value: string,
	right: number,
	bottom: number,
	ink: string
) {
	ctx.save()
	ctx.globalAlpha = 0.8
	drawShareText(ctx, label, right, bottom - STAT.labelFromBottom, {
		weight: 800,
		size: 10,
		color: ink,
		align: 'right',
	})
	ctx.restore()

	drawShareText(ctx, value, right, bottom - STAT.valueFromBottom, {
		weight: 900,
		size: 20,
		color: ink,
		align: 'right',
	})
}

function drawCardFace(
	ctx: CanvasRenderingContext2D,
	left: number,
	top: number,
	options: { title: string; emoji: string; accent: string; data: HabitShareData }
) {
	const { data, accent } = options
	const width = CARD.width - CARD.edge * 2
	const height = CARD.height - CARD.edge * 2
	const right = left + width - FACE.right
	const bottom = top + height
	const ink = readableInk(accent)
	const discX = left + FACE.left + (width - FACE.left - FACE.right) / 2
	const discY = top + FACE.top + DISC.radius

	ctx.save()
	ctx.globalAlpha = 0.55
	ctx.fillStyle = SHARE_LIGHT_INK
	ctx.beginPath()
	ctx.arc(discX, discY, DISC.radius + DISC.ring, 0, Math.PI * 2)
	ctx.fill()
	ctx.restore()

	ctx.fillStyle = mixColor(accent, SHARE_LIGHT_INK, 0.9)
	ctx.beginPath()
	ctx.arc(discX, discY, DISC.radius, 0, Math.PI * 2)
	ctx.fill()

	ctx.font = shareEmojiFont(DISC.emoji)
	ctx.textAlign = 'center'
	ctx.textBaseline = 'middle'
	ctx.fillText(options.emoji, discX, discY + 4)

	const nameWidth = width - FACE.left - FACE.right
	const nameSize = fittingNameSize(ctx, options.title, nameWidth)

	ctx.font = shareFont(900, nameSize)
	drawShareText(
		ctx,
		fitText(ctx, options.title, nameWidth),
		right,
		bottom - NAME.fromBottom,
		{ weight: 900, size: nameSize, color: ink, align: 'right' }
	)

	drawDivider(ctx, left + FACE.left, right, bottom - DIVIDER_FROM_BOTTOM, 1.5, ink)

	const percent =
		data.daysSoFar > 0 ? Math.round((data.doneThisMonth / data.daysSoFar) * 100) : 0

	drawStat(
		ctx,
		t('widgets.habit.share.canvas.streak'),
		t('widgets.canvas.shareDays', { count: toPersianDigits(data.streak) }),
		right,
		bottom,
		ink
	)
	drawStat(
		ctx,
		t('widgets.habit.share.canvas.done'),
		t('widgets.canvas.sharePercent', { value: toPersianDigits(percent) }),
		right - STAT.gap,
		bottom,
		ink
	)

	drawSideText(
		ctx,
		t('widgets.habit.share.canvas.side', { month: data.monthLabel }),
		left + SIDE.x,
		top + height / 2,
		SIDE.size,
		ink
	)
}

function rankRows(data: HabitShareData): RankRow[] {
	const rows: RankRow[] = [
		{
			rank: 1,
			value: t('widgets.canvas.shareDays', {
				count: toPersianDigits(data.doneThisMonth),
			}),
			label: t('widgets.habit.share.canvas.rank.done'),
		},
		{
			rank: 2,
			value: t('widgets.canvas.shareDays', {
				count: toPersianDigits(data.bestStreak),
			}),
			label: t('widgets.habit.share.canvas.rank.best'),
		},
	]

	if (data.goldenDay) {
		rows.push({
			rank: 3,
			value: t('widgets.habit.share.canvas.weekdays', { day: data.goldenDay }),
			label: t('widgets.habit.share.canvas.rank.golden'),
		})
	}

	return rows
}

export async function renderHabitShareCanvas(
	canvas: HTMLCanvasElement,
	options: RenderHabitShareCanvasOptions
) {
	const ctx = prepareShareCanvas(canvas)

	if (!ctx) throw new Error('Canvas is unavailable')

	const accent = options.color || DEFAULT_HABIT_COLOR
	const title = options.title || t('widgets.habit.share.canvas.myHabit')
	const emoji = options.emoji || DEFAULT_EMOJI
	const { data } = options
	const ink = posterInk(accent)

	await loadShareFonts()

	drawPoster(
		ctx,
		accent,
		t('widgets.habit.share.canvas.title', { month: data.monthName })
	)

	drawCollectible(
		ctx,
		CARD,
		[mixColor(accent, SHARE_LIGHT_INK, 0.08), mixColor(accent, '#000000', 0.25)],
		(left, top) => drawCardFace(ctx, left, top, { title, emoji, accent, data })
	)

	if (data.doneThisMonth === 0 && data.isCurrentMonth) {
		drawShareText(
			ctx,
			t('widgets.habit.share.canvas.startToday'),
			SHARE_CENTER_X,
			RANKS.top,
			{
				weight: 900,
				size: 22,
				color: ink,
				align: 'center',
			}
		)
	} else {
		drawRanks(ctx, rankRows(data), RANKS.top, RANKS.step, ink)
	}

	await drawShareFooter(ctx)
}
