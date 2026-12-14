import { useEffect, useState } from 'react'
import { CLOSE_WAIT_SECONDS, nextSecond } from '../utils/featured-rule'
import { useTabVisible } from './use-tab-visible'

export function useCloseCountdown(): number {
	const visible = useTabVisible()
	const [left, setLeft] = useState(CLOSE_WAIT_SECONDS)

	useEffect(() => {
		if (!visible || left === 0) return

		const timer = setTimeout(() => setLeft(nextSecond(left, visible)), 1000)

		return () => clearTimeout(timer)
	}, [left, visible])

	return left
}
