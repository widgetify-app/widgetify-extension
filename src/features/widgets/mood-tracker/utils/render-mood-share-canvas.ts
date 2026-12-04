import { type MessageKey, t } from '@/common/i18n'
import { nowDate } from '@/common/utils/trusted-time'
import { drawRoundedRect, mixColor } from '@/features/widgets/utils/canvas'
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
	readableInk,
	SHARE_CENTER_X,
	SHARE_DARK_INK,
	SHARE_LIGHT_INK,
	toPersianDigits,
} from '@/features/widgets/utils/share-card'
import type { MoodStatsResponse } from '@/services/mood-log/get-mood-stats.hook'
import { MOOD_ORDER, type Mood, moodShareMonth, tehranDay } from './mood-share-month'
import { JALALI_MONTH_KEYS } from './share-month'

const MOOD_COLORS: Record<Mood, string> = {
	excited: '#00d390',
	happy: '#7c8df0',
	normal: '#fcb700',
	sad: '#ff627d',
}

const MOUTHS: Record<Mood, string> = {
	excited: 'M19 36 Q30 49 41 36',
	happy: 'M21 37 Q30 45 39 37',
	normal: 'M22 41 L38 41',
	sad: 'M22 44 Q30 36 38 44',
}

const WORDS: Record<Mood, MessageKey> = {
	excited: 'widgets.moodTracker.share.canvas.word.excited',
	happy: 'widgets.moodTracker.share.canvas.word.happy',
	normal: 'widgets.moodTracker.share.canvas.word.normal',
	sad: 'widgets.moodTracker.share.canvas.word.sad',
}

const LARGE = { width: 128, height: 176, face: 31 }
const SMALL = { width: 112, height: 150, face: 25 }
const SLOTS = [
	{ centerX: 286, centerY: 136, angle: 4, size: LARGE },
	{ centerX: 142, centerY: 150, angle: -3, size: LARGE },
	{ centerX: 270, centerY: 309, angle: -2, size: SMALL },
	{ centerX: 160, centerY: 319, angle: 3, size: SMALL },
]
const FACE = { right: 10, left: 20, top: 10 }
const EDGE = 2.5
const RADIUS = 16
const RANKS = { top: 420, step: 24 }

interface RenderMoodShareCanvasOptions {
	stats: MoodStatsResponse
	year: number
	month: number
}

interface RankedMood {
	mood: Mood
	count: number
	percent: number
}

function drawMoodFace(
	ctx: CanvasRenderingContext2D,
	mood: Mood,
	centerX: number,
	centerY: number,
	radius: number
) {
	const scale = radius / 30

	ctx.save()
	ctx.globalAlpha = 0.55
	ctx.fillStyle = SHARE_LIGHT_INK
	ctx.beginPath()
	ctx.arc(centerX, centerY, radius + 3, 0, Math.PI * 2)
	ctx.fill()
	ctx.restore()

	ctx.save()
	ctx.translate(centerX - radius, centerY - radius)
	ctx.scale(scale, scale)

	ctx.fillStyle = mixColor(MOOD_COLORS[mood], SHARE_LIGHT_INK, 0.88)
	ctx.beginPath()
	ctx.arc(30, 30, 30, 0, Math.PI * 2)
	ctx.fill()

	ctx.fillStyle = SHARE_DARK_INK
	drawRoundedRect(ctx, 19, 20, 6, 10, 3)
	ctx.fill()
	drawRoundedRect(ctx, 35, 20, 6, 10, 3)
	ctx.fill()

	ctx.strokeStyle = SHARE_DARK_INK
	ctx.lineWidth = 3.5
	ctx.lineCap = 'round'
	ctx.stroke(new Path2D(MOUTHS[mood]))
	ctx.restore()
}

function drawMoodCard(
	ctx: CanvasRenderingContext2D,
	item: RankedMood,
	rank: number,
	monthName: string
) {
	const slot = SLOTS[rank - 1]
	const { size } = slot
	const color = MOOD_COLORS[item.mood]
	const ink = readableInk(color)
	const card: CollectibleCard = {
		centerX: slot.centerX,
		centerY: slot.centerY,
		width: size.width,
		height: size.height,
		radius: RADIUS,
		edge: EDGE,
		angle: slot.angle,
	}

	drawCollectible(
		ctx,
		card,
		[mixColor(color, SHARE_LIGHT_INK, 0.08), mixColor(color, '#000000', 0.12)],
		(left, top) => {
			const width = size.width - EDGE * 2
			const height = size.height - EDGE * 2
			const right = left + width - FACE.right
			const bottom = top + height
			const faceX = left + FACE.left + (width - FACE.left - FACE.right) / 2

			drawMoodFace(ctx, item.mood, faceX, top + FACE.top + size.face, size.face)

			drawShareText(ctx, t(WORDS[item.mood]), right, bottom - 44, {
				weight: 900,
				size: 17,
				color: ink,
				align: 'right',
			})

			drawDivider(ctx, left + FACE.left, right, bottom - 31, 1, ink)

			const stats: [MessageKey, string][] = [
				[
					'widgets.moodTracker.share.canvas.dayLabel',
					toPersianDigits(item.count),
				],
				[
					'widgets.moodTracker.share.canvas.shareLabel',
					t('widgets.canvas.sharePercent', {
						value: toPersianDigits(item.percent),
					}),
				],
			]

			stats.forEach(([label, value], index) => {
				const statRight = right - index * 34

				ctx.save()
				ctx.globalAlpha = 0.8
				drawShareText(ctx, t(label), statRight, bottom - 22, {
					weight: 800,
					size: 7,
					color: ink,
					align: 'right',
				})
				ctx.restore()

				drawShareText(ctx, value, statRight, bottom - 11, {
					weight: 900,
					size: 12,
					color: ink,
					align: 'right',
				})
			})

			drawSideText(
				ctx,
				t('widgets.moodTracker.share.canvas.side', {
					rank: toPersianDigits(rank),
					month: monthName,
				}),
				left + 7,
				top + height / 2,
				7.5,
				ink
			)
		}
	)
}

function rankMoods(counts: Record<Mood, number>, logged: number): RankedMood[] {
	return MOOD_ORDER.map((mood) => ({
		mood,
		count: counts[mood],
		percent: logged > 0 ? Math.round((counts[mood] / logged) * 100) : 0,
	})).sort((a, b) => b.count - a.count)
}

export async function renderMoodShareCanvas(
	canvas: HTMLCanvasElement,
	options: RenderMoodShareCanvasOptions
) {
	const ctx = prepareShareCanvas(canvas)

	if (!ctx) throw new Error('Canvas is unavailable')

	const { stats, year, month } = options
	const summary = moodShareMonth(stats.logs, { year, month }, tehranDay(nowDate()))
	const accent = MOOD_COLORS[summary.accent]
	const monthName = t(JALALI_MONTH_KEYS[month - 1])
	const ranked = rankMoods(summary.counts, summary.logged)
	const ink = posterInk(accent)

	await loadShareFonts()

	drawPoster(
		ctx,
		accent,
		t('widgets.moodTracker.share.canvas.title', { month: monthName })
	)

	ranked.forEach((item, index) => {
		drawMoodCard(ctx, item, index + 1, monthName)
	})

	if (summary.logged === 0) {
		drawShareText(
			ctx,
			t('widgets.moodTracker.share.canvas.empty'),
			SHARE_CENTER_X,
			RANKS.top + RANKS.step,
			{ weight: 900, size: 22, color: ink, align: 'center' }
		)
	} else {
		drawRanks(
			ctx,
			ranked.map((item, index) => ({
				rank: index + 1,
				value: t(WORDS[item.mood]),
				label: t('widgets.canvas.shareDays', {
					count: toPersianDigits(item.count),
				}),
			})),
			RANKS.top,
			RANKS.step,
			ink
		)
	}

	await drawShareFooter(ctx)
}
