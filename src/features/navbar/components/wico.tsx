import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Analytics from '@/analytics'
import skiSheet from '@/assets/images/wico/ski.png'
import snowballsSheet from '@/assets/images/wico/snowballs.png'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { useGeneralSetting } from '@/context/general-setting.context'
import { WICO_ANIMATIONS } from '../utils/wico-animations'
import {
	WICO_ART_SIZE,
	WICO_ART_SPILL,
	WICO_HEIGHT,
	WICO_WIDTH,
} from '../utils/wico-place'
import { WicoNote } from './wico-note'

const SHEETS = { snowballs: snowballsSheet, ski: skiSheet }

interface WicoProps {
	viewportWidth: number
	right: number
	barTop: number
	besideCard: boolean
	shown: boolean
}

export function Wico({ viewportWidth, right, barTop, besideCard, shown }: WicoProps) {
	const { isOptimalMode } = useGeneralSetting()
	const [animation, setAnimation] = useState(0)
	const [hovered, setHovered] = useState(false)
	const [focused, setFocused] = useState(false)
	const stripRef = useRef<HTMLSpanElement>(null)
	const announced = useRef(false)
	const noteId = useId()
	const moves = shown && !isOptimalMode
	const showsNote = shown && (hovered || focused)
	const bottom = barTop - 1

	useEffect(() => {
		const strip = stripRef.current

		if (!moves || !strip) return

		const { frames, frameMs } = WICO_ANIMATIONS[animation]
		let frame = 0
		let paint = 0
		let timer = setTimeout(waitForPaint, frameMs)

		function waitForPaint() {
			paint = requestAnimationFrame(showNext)
		}

		function showNext() {
			if (!strip) return

			frame = (frame + 1) % frames
			strip.style.transform = `translateX(${-frame * WICO_ART_SIZE}px)`
			timer = setTimeout(waitForPaint, frameMs)
		}

		return () => {
			clearTimeout(timer)
			cancelAnimationFrame(paint)
			strip.style.transform = ''
		}
	}, [moves, animation])

	const announceNote = useCallback(() => {
		if (announced.current) return

		announced.current = true
		Analytics.event('wico_event_shown')
	}, [])

	const playNext = () => {
		const next = (animation + 1) % WICO_ANIMATIONS.length

		setAnimation(next)
		Analytics.event('wico_clicked', { animation: WICO_ANIMATIONS[next].name })
	}

	return (
		<>
			<button
				type="button"
				aria-label={t('navbar.wico.play')}
				aria-describedby={showsNote ? noteId : undefined}
				inert={!shown}
				onClick={playNext}
				onPointerEnter={() => setHovered(true)}
				onPointerLeave={() => setHovered(false)}
				onFocus={(event) =>
					setFocused(event.currentTarget.matches(':focus-visible'))
				}
				onBlur={() => setFocused(false)}
				className="fixed z-float cursor-pointer rounded-xl transition-[right,bottom] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:focus-ring"
				style={{
					right,
					bottom: shown ? bottom : -WICO_ART_SIZE,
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
					<span ref={stripRef} className="absolute inset-0">
						{WICO_ANIMATIONS.map(({ name, frames }, index) => (
							<img
								key={name}
								src={SHEETS[name]}
								alt=""
								draggable={false}
								className={cn(
									'absolute top-0 left-0 h-full max-w-none [image-rendering:pixelated]',
									index !== animation && 'opacity-0'
								)}
								style={{ width: frames * WICO_ART_SIZE }}
							/>
						))}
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
					onShown={announceNote}
				/>
			)}
		</>
	)
}
