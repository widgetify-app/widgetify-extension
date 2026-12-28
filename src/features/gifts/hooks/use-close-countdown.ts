import { useEffect, useState } from 'react'
import { nextSecond } from '../utils/featured-rule'
import { useTabVisible } from './use-tab-visible'

export function useCloseCountdown(seconds: number): number {
	const visible = useTabVisible()
	const [left, setLeft] = useState(seconds)

	useEffect(() => {
		if (!visible || left === 0) return

		const timer = setTimeout(() => setLeft(nextSecond(left, visible)), 1000)

		return () => clearTimeout(timer)
	}, [left, visible])

	return left
}
