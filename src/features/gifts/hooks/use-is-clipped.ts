import { type RefObject, useLayoutEffect, useState } from 'react'

export function useIsClipped(
	ref: RefObject<HTMLElement | null>,
	enabled: boolean
): boolean {
	const [clipped, setClipped] = useState(false)

	useLayoutEffect(() => {
		const element = ref.current

		if (!element || !enabled) return

		const measure = () =>
			setClipped(
				element.scrollHeight > element.clientHeight + 1 ||
					element.scrollWidth > element.clientWidth + 1
			)

		measure()

		const observer = new ResizeObserver(measure)

		observer.observe(element)

		return () => observer.disconnect()
	}, [ref, enabled])

	return clipped
}
