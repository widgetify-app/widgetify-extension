import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Analytics from '@/analytics'
import danceSheet from '@/assets/images/wico/dance.webp'
import helloSheet from '@/assets/images/wico/hello.webp'
import skiSheet from '@/assets/images/wico/ski.webp'
import snowballsSheet from '@/assets/images/wico/snowballs.webp'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { useGeneralSetting } from '@/context/general-setting.context'
import { wicoAnimations } from '../utils/wico-animations'
import { nextWicoLine, wicoLines } from '../utils/wico-lines'
import {
	coversWico,
	WICO_ART_SIZE,
	WICO_ART_SPILL,
	WICO_HEIGHT,
	WICO_WIDTH,
} from '../utils/wico-place'
import { WicoNote } from './wico-note'

const SHEETS = {
	snowballs: snowballsSheet,
	ski: skiSheet,
	hello: helloSheet,
	dance: danceSheet,
}

interface WicoProps {
	viewportWidth: number
	right: number
	barTop: number
	besideCard: boolean
	shown: boolean
	isChristmas: boolean
}

export function Wico({
	viewportWidth,
	right,
	barTop,
	besideCard,
	shown,
	isChristmas,
}: WicoProps) {
	const { isOptimalMode } = useGeneralSetting()
	const animations = wicoAnimations(isChristmas)
	const [animation, setAnimation] = useState(0)
	const { name, frames, frameMs, order } = animations[animation]
	const [hovered, setHovered] = useState(false)
	const [focused, setFocused] = useState(false)
	const [dismissed, setDismissed] = useState(false)
	const [line, setLine] = useState(() =>
		nextWicoLine(wicoLines(isChristmas), null, Math.random())
	)
	const [isInTheWay, setIsInTheWay] = useState(false)
	const stripRef = useRef<HTMLSpanElement>(null)
	const frameRef = useRef(0)
	const announced = useRef(false)
	const noteId = useId()
	const ducks = isInTheWay && !focused
	const isUp = shown && !ducks
	const moves = isUp && !isOptimalMode
	const showsNote = isUp && (hovered || focused) && !dismissed
	const bottom = barTop - 1

	useEffect(() => {
		if (!shown) return

		const onPointerOver = ({ target }: PointerEvent) => {
			const widget =
				target instanceof Element ? target.closest('[data-widget]') : null
			const spot = {
				viewportWidth,
				viewportHeight: window.innerHeight,
				right,
				bottom,
			}

			setIsInTheWay(
				widget !== null && coversWico(widget.getBoundingClientRect(), spot)
			)
		}

		document.addEventListener('pointerover', onPointerOver, { passive: true })

		return () => {
			document.removeEventListener('pointerover', onPointerOver)
			setIsInTheWay(false)
		}
	}, [shown, viewportWidth, right, bottom])

	useEffect(() => {
		if (shown) return

		setHovered(false)
		setFocused(false)
		setDismissed(false)
	}, [shown])

	useEffect(() => {
		if (!showsNote) return

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') setDismissed(true)
		}

		document.addEventListener('keydown', onKeyDown)
		return () => document.removeEventListener('keydown', onKeyDown)
	}, [showsNote])

	useEffect(() => {
		const strip = stripRef.current

		if (!moves || !strip) {
			frameRef.current = 0
			if (strip) strip.style.transform = ''
			return
		}

		let paint = 0
		let timer = setTimeout(waitForPaint, frameMs)

		function waitForPaint() {
			paint = requestAnimationFrame(showNext)
		}

		function showNext() {
			if (!strip) return

			const shownFrame = order[frameRef.current]
			frameRef.current = (frameRef.current + 1) % order.length
			const nextFrame = order[frameRef.current]

			if (nextFrame !== shownFrame) {
				strip.style.transform = `translateX(${-nextFrame * WICO_ART_SIZE}px)`
			}
			timer = setTimeout(waitForPaint, frameMs)
		}

		return () => {
			clearTimeout(timer)
			cancelAnimationFrame(paint)
			frameRef.current = 0
			strip.style.transform = ''
		}
	}, [moves, frameMs, order])

	useEffect(() => {
		if (showsNote) return
		setLine((last) => nextWicoLine(wicoLines(isChristmas), last, Math.random()))
	}, [showsNote, isChristmas])

	const announceNote = useCallback(() => {
		if (announced.current) return

		announced.current = true
		Analytics.event('wico_event_shown')
	}, [])

	const playNext = () => {
		const next = (animation + 1) % animations.length

		frameRef.current = 0
		if (stripRef.current) stripRef.current.style.transform = ''
		setAnimation(next)
		Analytics.event('wico_clicked', { animation: animations[next].name })
	}

	return (
		<>
			<button
				type="button"
				aria-label={t('navbar.wico.play')}
				aria-describedby={showsNote ? noteId : undefined}
				inert={!isUp}
				onClick={playNext}
				onPointerEnter={() => {
					setDismissed(false)
					setHovered(true)
				}}
				onPointerLeave={() => {
					setHovered(false)
					setDismissed(false)
				}}
				onFocus={(event) => {
					setDismissed(false)
					setFocused(event.currentTarget.matches(':focus-visible'))
				}}
				onBlur={() => {
					setFocused(false)
					setDismissed(false)
				}}
				className={cn(
					'fixed right-0 bottom-0 z-float cursor-pointer rounded-xl focus-visible:focus-ring',
					!isOptimalMode &&
						'transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]'
				)}
				style={{
					transform: `translate3d(${-right}px, ${shown ? -bottom : WICO_ART_SIZE}px, 0)`,
					width: WICO_WIDTH,
					height: WICO_HEIGHT,
				}}
			>
				<span
					className="absolute bottom-0 overflow-hidden pointer-events-none"
					style={{
						left: -WICO_ART_SPILL,
						width: WICO_ART_SIZE,
						height: WICO_ART_SIZE,
					}}
				>
					<span
						className={cn(
							'absolute inset-0 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]',
							ducks && 'translate-y-full'
						)}
					>
						<span
							ref={stripRef}
							className="absolute inset-0 will-change-transform"
						>
							<img
								key={name}
								src={SHEETS[name]}
								alt=""
								draggable={false}
								decoding="sync"
								className="absolute top-0 left-0 h-full max-w-none [image-rendering:pixelated]"
								style={{ width: frames * WICO_ART_SIZE }}
							/>
						</span>
					</span>
				</span>
			</button>
			{showsNote && (
				<WicoNote
					id={noteId}
					viewportWidth={viewportWidth}
					wicoRight={right}
					wicoBottom={bottom}
					besideCard={besideCard}
					line={line}
					onShown={announceNote}
				/>
			)}
		</>
	)
}
