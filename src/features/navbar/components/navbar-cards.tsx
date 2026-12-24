import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'
import { t } from '@/common/i18n'
import { Motion as motion } from '@/common/motion'
import { cn } from '@/common/utils/cn'
import { useAuth } from '@/context/auth.context'
import { useGeneralSetting } from '@/context/general-setting.context'
import { useFeaturedBubble, useGiftBubble } from '@/features/gifts/gifts'
import { useMobilePromoBubble } from '@/features/mobile-promo/mobile-promo'
import { Icon } from '@/icons'
import { useBubbleAnchor } from '../hooks/use-bubble-anchor'
import {
	bubbleAnchor,
	bubbleWidth,
	featuredPictureHeight,
	PEEK_HEIGHT,
	promoPictureHeight,
	promoShift,
} from '../utils/bubble-anchor'
import { type CardName, GRACE_MS, stackLayout, stackNext } from '../utils/bubble-stack'
import { wicoRight } from '../utils/wico-place'
import { BubbleTail } from './bubble-tail'
import { Wico } from './wico'

const GIFT_WIDTH = 300
const PROMO_WIDTH = 352
const PROMO_CARD_ID = 'navbar-promo-card'
const SPRING = { type: 'spring', stiffness: 420, damping: 36 } as const
const ENTRY = { duration: 0.2, ease: 'easeOut' } as const

interface NavbarCardsProps {
	mode: 'open' | 'closed' | 'none'
	wrapRef: RefObject<HTMLElement | null>
	innerRef: RefObject<HTMLElement | null>
	logoRef: RefObject<HTMLElement | null>
	handleRef: RefObject<HTMLElement | null>
}

function Entry({ children }: { children: ReactNode }) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={ENTRY}
		>
			{children}
		</motion.div>
	)
}

export function NavbarCards({
	mode,
	wrapRef,
	innerRef,
	logoRef,
	handleRef,
}: NavbarCardsProps) {
	const measured = useBubbleAnchor(
		{ wrap: wrapRef, inner: innerRef, logo: logoRef, handle: handleRef },
		mode === 'open'
	)
	const { wicoEnabled } = useGeneralSetting()
	const isChristmas = useAuth().user?.christmasSnow === true
	const [expanded, setExpanded] = useState(false)
	const [picked, setPicked] = useState<CardName | null>(null)
	const graceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const peekRef = useRef<HTMLButtonElement>(null)
	const focusPeek = useRef(false)
	const stackRef = useRef<HTMLDivElement>(null)

	const viewportWidth = measured?.viewportWidth ?? 0
	const viewportHeight = measured?.viewportHeight ?? 0

	const giftCard = useGiftBubble()
	const featuredCard = useFeaturedBubble()
	const renderPromo = useMobilePromoBubble()
	const layout = stackLayout({
		gift: giftCard !== null,
		featured: featuredCard !== null,
		promo: renderPromo !== null,
		picked,
	})
	const hasBehind = layout.behind !== null
	const expands = layout.press === 'open'
	const open = expanded && expands

	const frontWidth = layout.front === 'gift' ? GIFT_WIDTH : PROMO_WIDTH
	const anchor =
		measured && mode !== 'none'
			? bubbleAnchor({
					viewportWidth,
					mode: mode === 'open' ? 'open' : 'closed',
					cardWidth: frontWidth,
					frontWidth,
					barStartX: measured.barStartX,
					logoCenterX: measured.logoCenterX,
					handleCenterX: measured.handleCenterX,
					anchorTopFromBottom:
						mode === 'open'
							? measured.barTopFromBottom
							: measured.handleTopFromBottom,
				})
			: null

	const featuredPicture = anchor
		? featuredPictureHeight(viewportHeight, anchor.bottom, hasBehind)
		: 170

	const peekRoom = layout.press === 'swap' ? PEEK_HEIGHT : 0
	const pictureHeight = anchor
		? promoPictureHeight(viewportHeight, anchor.bottom + peekRoom, open)
		: 170

	const gift = layout.front === 'gift' ? giftCard?.render() : null

	const peekTitle = {
		featured: featuredCard?.name,
		gift: giftCard?.title,
		promo: t('mobilePromo.title'),
	}

	const featured =
		layout.front === 'featured'
			? featuredCard?.render({ pictureHeight: featuredPicture })
			: null

	const collapse = () => {
		focusPeek.current = true
		setExpanded((current) => stackNext(current, 'press-chevron', expands))
	}

	const promo = renderPromo?.({
		pictureHeight,
		onCollapse: open ? collapse : undefined,
		cardId: PROMO_CARD_ID,
	})

	useEffect(() => {
		if (!hasBehind) setExpanded(false)
	}, [hasBehind])

	useEffect(() => {
		if (!expanded && focusPeek.current) {
			focusPeek.current = false
			peekRef.current?.focus()
		}
	}, [expanded])

	useEffect(() => () => clearTimeout(graceTimer.current), [])

	const hasCard = anchor !== null && layout.front !== null
	const wicoSpot =
		measured && wicoEnabled
			? wicoRight({
					viewportWidth,
					barStartX: measured.barStartX,
					logoCenterX: measured.logoCenterX,
					card: hasCard
						? {
								right: anchor.right,
								width: bubbleWidth(
									hasBehind ? PROMO_WIDTH : frontWidth,
									viewportWidth
								),
							}
						: null,
				})
			: null
	const wico = measured && wicoSpot !== null && (
		<Wico
			key={isChristmas ? 'christmas' : 'ordinary'}
			isChristmas={isChristmas}
			viewportWidth={viewportWidth}
			right={wicoSpot}
			barTop={measured.barTopFromBottom}
			besideCard={hasCard}
			shown={mode === 'open'}
		/>
	)

	if (!anchor || (!gift && !featured && !promo)) return <>{wico}</>

	const hoverIn = (pointerType: string) => {
		if (pointerType === 'touch') return

		clearTimeout(graceTimer.current)
		setExpanded((current) => stackNext(current, 'hover-in', expands))
	}

	const hoverOut = (pointerType: string) => {
		if (pointerType === 'touch') return

		clearTimeout(graceTimer.current)
		graceTimer.current = setTimeout(
			() => setExpanded((current) => stackNext(current, 'hover-out', expands)),
			GRACE_MS
		)
	}

	const shift =
		mode === 'none'
			? 0
			: promoShift({
					viewportWidth,
					frontStartEdge: viewportWidth - anchor.right,
					frontWidth: anchor.width,
					promoWidth: bubbleWidth(PROMO_WIDTH, viewportWidth),
					mode,
				})

	const shell = (node: ReactNode, width: number) => (
		<div className="relative" style={{ width: bubbleWidth(width, viewportWidth) }}>
			<Entry>{node}</Entry>
			<BubbleTail fromStart={anchor.tailFromStart} />
		</div>
	)

	return (
		<>
			{wico}
			<motion.div
				ref={stackRef}
				initial={{ right: anchor.right, bottom: anchor.bottom }}
				animate={{ right: anchor.right, bottom: anchor.bottom }}
				transition={SPRING}
				className="fixed flex flex-col items-start z-float"
				style={{ width: anchor.width }}
				onPointerEnter={(event) => hoverIn(event.pointerType)}
				onPointerLeave={(event) => hoverOut(event.pointerType)}
				onFocus={(event) => {
					if ((event.target as EventTarget | null) === peekRef.current) {
						setExpanded((current) => stackNext(current, 'focus-in', expands))
					}
				}}
				onBlur={(event) => {
					if (!stackRef.current?.contains(event.relatedTarget as Node | null)) {
						setExpanded((current) => stackNext(current, 'focus-out', expands))
					}
				}}
				onKeyDown={(event) => {
					if (event.key !== 'Escape' || !open) return

					event.stopPropagation()
					focusPeek.current = true
					setExpanded((current) => stackNext(current, 'escape', expands))
				}}
			>
				{hasBehind && (
					<motion.div
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ ...ENTRY, delay: 0.1 }}
						className={cn(open ? 'sr-only' : '-mb-4')}
						style={{
							marginInline: 14,
							width: bubbleWidth(frontWidth, viewportWidth) - 28,
						}}
					>
						<button
							ref={peekRef}
							type="button"
							aria-expanded={expands ? open : undefined}
							aria-controls={expands ? PROMO_CARD_ID : undefined}
							onClick={() => {
								if (layout.press === 'swap') {
									setPicked(layout.behind)
									return
								}

								setExpanded((current) =>
									stackNext(current, 'press-peek', expands)
								)
							}}
							className="flex h-13.5 w-full cursor-pointer items-start gap-2 rounded-t-2xl border border-b-0 border-line bg-glass-surface-2 px-4 pt-2.5 text-start shadow-md focus-visible:focus-ring"
						>
							<span className="flex-1 min-w-0 text-xs font-semibold truncate text-fg-strong">
								{layout.behind && peekTitle[layout.behind]}
							</span>
							{layout.behind === 'featured' && (
								<span className="px-2 font-semibold rounded-full shrink-0 bg-fill-2 text-2xs text-fg">
									{t('gifts.featured.chip')}
								</span>
							)}
							<Icon name="chevronUp" size={14} className="text-fg" />
						</button>
					</motion.div>
				)}
				{open && (
					<div
						className="mb-2.5"
						style={{
							width: bubbleWidth(PROMO_WIDTH, viewportWidth),
							transform: `translateX(${shift}px)`,
						}}
					>
						<Entry>{promo}</Entry>
					</div>
				)}
				{layout.front === 'gift' && shell(gift, GIFT_WIDTH)}
				{layout.front === 'featured' && shell(featured, PROMO_WIDTH)}
				{layout.front === 'promo' && shell(promo, PROMO_WIDTH)}
			</motion.div>
		</>
	)
}
