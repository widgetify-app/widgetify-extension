import { type RefObject, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { BAR_OPEN_BOTTOM } from '../utils/bubble-anchor'

interface BubbleMeasure {
	viewportWidth: number
	viewportHeight: number
	barStartX: number
	logoCenterX: number
	handleCenterX: number
	barTopFromBottom: number
	handleTopFromBottom: number
}

interface Refs {
	wrap: RefObject<HTMLElement | null>
	inner: RefObject<HTMLElement | null>
	logo: RefObject<HTMLElement | null>
	handle: RefObject<HTMLElement | null>
}

const SETTLE_MS = 560

function measure(refs: Refs): BubbleMeasure | null {
	const wrap = refs.wrap.current
	const inner = refs.inner.current
	const logo = refs.logo.current
	const handle = refs.handle.current

	if (!wrap || !inner || !logo || !handle) return null

	const viewportWidth = document.documentElement.clientWidth
	const innerRect = inner.getBoundingClientRect()
	const logoRect = logo.getBoundingClientRect()
	const handleRect = handle.getBoundingClientRect()
	const scale = inner.offsetWidth > 0 ? innerRect.width / inner.offsetWidth : 1
	const innerLeft = (viewportWidth - wrap.offsetWidth) / 2 + inner.offsetLeft

	return {
		viewportWidth,
		viewportHeight: window.innerHeight,
		barStartX: innerLeft + inner.offsetWidth,
		logoCenterX:
			innerLeft + (logoRect.left + logoRect.width / 2 - innerRect.left) / scale,
		handleCenterX: handleRect.left + handleRect.width / 2,
		barTopFromBottom: BAR_OPEN_BOTTOM + inner.offsetHeight,
		handleTopFromBottom: handle.offsetHeight,
	}
}

export function useBubbleAnchor(refs: Refs, barOpen: boolean): BubbleMeasure | null {
	const [measured, setMeasured] = useState<BubbleMeasure | null>(null)
	const { wrap, inner, logo, handle } = refs

	const update = useCallback(() => {
		setMeasured(measure({ wrap, inner, logo, handle }))
	}, [wrap, inner, logo, handle])

	useLayoutEffect(() => {
		update()

		const settle = setTimeout(update, SETTLE_MS)

		return () => clearTimeout(settle)
	}, [update, barOpen])

	useEffect(() => {
		let frame = 0
		const onResize = () => {
			cancelAnimationFrame(frame)
			frame = requestAnimationFrame(update)
		}
		const observer = new ResizeObserver(onResize)

		for (const element of [wrap.current, inner.current, logo.current]) {
			if (element) observer.observe(element)
		}

		window.addEventListener('resize', onResize)

		return () => {
			cancelAnimationFrame(frame)
			observer.disconnect()
			window.removeEventListener('resize', onResize)
		}
	}, [update, wrap, inner, logo])

	return measured
}
