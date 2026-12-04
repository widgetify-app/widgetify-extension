import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { nowMs } from '@/common/utils/trusted-time'
import { useAuth } from '@/context/auth.context'
import { useGetGifts } from '@/services/gifts/gifts.hook'
import { giftsKeys } from '@/services/gifts/gifts.keys'
import { nextRefreshAt, refreshDelay } from '../utils/tehran-day'

export function useGiftDayRefresh() {
	const { isAuthenticated } = useAuth()
	const { data } = useGetGifts({ enabled: isAuthenticated })
	const queryClient = useQueryClient()
	const items = data?.items

	useEffect(() => {
		if (!isAuthenticated || !items) return

		let target = nextRefreshAt(items, nowMs())
		let timer: ReturnType<typeof setTimeout> | undefined

		if (target === null) return

		const arm = () => {
			if (target === null) return

			timer = setTimeout(fire, refreshDelay(target, nowMs()))
		}

		const fire = () => {
			if (target !== null && nowMs() >= target) {
				queryClient.invalidateQueries({ queryKey: giftsKeys.inbox })
				target = nextRefreshAt(items, nowMs())
			}

			arm()
		}

		const onVisible = () => {
			if (document.visibilityState !== 'visible') return
			if (target === null || nowMs() < target) return

			clearTimeout(timer)
			fire()
		}

		arm()
		document.addEventListener('visibilitychange', onVisible)

		return () => {
			clearTimeout(timer)
			document.removeEventListener('visibilitychange', onVisible)
		}
	}, [isAuthenticated, items, queryClient])
}
