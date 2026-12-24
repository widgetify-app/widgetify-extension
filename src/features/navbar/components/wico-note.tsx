import { useEffect, useRef } from 'react'
import { type MessageKey, t } from '@/common/i18n'
import { getCurrentDate } from '@/common/utils/date-events'
import { useGeneralSetting } from '@/context/general-setting.context'
import { useGetEvents } from '@/services/date/get-events.hook'
import { drawWicoNote } from '../utils/draw-wico-note'
import { pinnedTitles } from '../utils/pinned-events'
import { WICO_ART_SIZE } from '../utils/wico-place'

const GAP = 2
const TITLE_SEPARATOR = '\n'

interface WicoNoteProps {
	id: string
	viewportWidth: number
	wicoRight: number
	wicoBottom: number
	besideCard: boolean
	line: MessageKey
	onShown: () => void
}

export function WicoNote({
	id,
	viewportWidth,
	wicoRight,
	wicoBottom,
	besideCard,
	line,
	onShown,
}: WicoNoteProps) {
	const { selected_timezone: timezone } = useGeneralSetting()
	const { data: events, isFetching } = useGetEvents()
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const titles = events ? pinnedTitles(events, getCurrentDate(timezone.value)) : []
	const hasEvent = titles.length > 0
	const isWaiting = !events && isFetching
	const text = hasEvent ? titles.join(TITLE_SEPARATOR) : isWaiting ? '' : t(line)

	useEffect(() => {
		if (hasEvent) onShown()
	}, [hasEvent, onShown])

	useEffect(() => {
		if (!text) return

		let cancelled = false
		const font = `700 14px ${getComputedStyle(document.body).fontFamily}`
		const draw = () => {
			if (cancelled || !canvasRef.current) return

			drawWicoNote(canvasRef.current, text.split(TITLE_SEPARATOR), font, {
				viewportWidth,
				wicoRight,
				besideCard,
			})
		}

		document.fonts.load(font, text).then(draw, draw)

		return () => {
			cancelled = true
		}
	}, [text, viewportWidth, wicoRight, besideCard])

	if (!text) return null

	return (
		<canvas
			ref={canvasRef}
			id={id}
			role="img"
			aria-label={
				hasEvent
					? t('navbar.wico.today', {
							events: titles.join(t('navbar.wico.and')),
						})
					: text
			}
			width={0}
			height={0}
			className="fixed pointer-events-none z-float [image-rendering:pixelated]"
			style={{ bottom: wicoBottom + WICO_ART_SIZE + GAP }}
		/>
	)
}
