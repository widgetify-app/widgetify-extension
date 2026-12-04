import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'
import { t } from '@/common/i18n'
import { Motion as motion } from '@/common/motion'
import { cn } from '@/common/utils/cn'
import { useGiftBubble } from '@/features/gifts/gifts'
import { useMobilePromoBubble } from '@/features/mobile-promo/mobile-promo'
import { Icon } from '@/icons'
import { useBubbleAnchor } from '../hooks/use-bubble-anchor'
import {
	bubbleAnchor,
	bubbleWidth,
	promoPictureHeight,
	promoShift,
} from '../utils/bubble-anchor'
import { GRACE_MS, stackLayout, stackNext } from '../utils/bubble-stack'
import { BubbleTail } from './bubble-tail'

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
	const [expanded, setExpanded] = useState(false)
	const graceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const peekRef = useRef<HTMLButtonElement>(null)
	const focusPeek = useRef(false)
	const stackRef = useRef<HTMLDivElement>(null)

	const viewportWidth = measured?.viewportWidth ?? 0
	const viewportHeight = measured?.viewportHeight ?? 0

	const gift = useGiftBubble()
	const renderPromo = useMobilePromoBubble()
	const layout = stackLayout(gift !== null, renderPromo !== null)
	const hasBehind = layout.behind !== null
	const open = expanded && hasBehind
	const overGift = open && layout.front === 'gift'

	const frontWidth = layout.front === 'promo' ? PROMO_WIDTH : GIFT_WIDTH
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

	const pictureHeight = anchor
		? promoPictureHeight(viewportHeight, anchor.bottom, overGift)
		: 170

	const collapse = () => {
		focusPeek.current = true
		setExpanded((current) => stackNext(current, 'press-chevron', hasBehind))
	}

	const promo = renderPromo?.({
		pictureHeight,
		onCollapse: overGift ? collapse : undefined,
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

	if (!anchor || (!gift && !promo)) return null

	const hoverIn = (pointerType: string) => {
		if (pointerType === 'touch') return

		clearTimeout(graceTimer.current)
		setExpanded((current) => stackNext(current, 'hover-in', hasBehind))
	}

	const hoverOut = (pointerType: string) => {
		if (pointerType === 'touch') return

		clearTimeout(graceTimer.current)
		graceTimer.current = setTimeout(
			() => setExpanded((current) => stackNext(current, 'hover-out', hasBehind)),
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
					setExpanded((current) => stackNext(current, 'focus-in', hasBehind))
				}
			}}
			onBlur={(event) => {
				if (!stackRef.current?.contains(event.relatedTarget as Node | null)) {
					setExpanded((current) => stackNext(current, 'focus-out', hasBehind))
				}
			}}
			onKeyDown={(event) => {
				if (event.key !== 'Escape' || !open) return

				event.stopPropagation()
				focusPeek.current = true
				setExpanded((current) => stackNext(current, 'escape', hasBehind))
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
						width: bubbleWidth(GIFT_WIDTH, viewportWidth) - 28,
					}}
				>
					<button
						ref={peekRef}
						type="button"
						aria-expanded={open}
						aria-controls={PROMO_CARD_ID}
						onClick={() =>
							setExpanded((current) =>
								stackNext(current, 'press-peek', hasBehind)
							)
						}
						className="flex h-13.5 w-full cursor-pointer items-start gap-2 rounded-t-2xl border border-b-0 border-line bg-glass-surface-2 px-4 pt-2.5 text-start shadow-md focus-visible:focus-ring"
					>
						<span className="flex-1 text-xs font-semibold text-fg-strong">
							{t('mobilePromo.title')}
						</span>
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
			{layout.front === 'promo' && shell(promo, PROMO_WIDTH)}
		</motion.div>
	)
}
