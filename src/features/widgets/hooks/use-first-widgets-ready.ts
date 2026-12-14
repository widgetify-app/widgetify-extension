import { useEffect, useState } from 'react'
import { preloadWidgets } from '@/features/widgets/registry'
import type { StoredWidget } from '../utils/layout-engine/types'

export function useFirstWidgetsReady(isLoaded: boolean, layout: StoredWidget[]) {
	const [isReady, setIsReady] = useState(false)

	useEffect(() => {
		if (!isLoaded || isReady) return

		let isCurrent = true
		void preloadWidgets(layout.map((widget) => widget.id)).then(() => {
			if (isCurrent) setIsReady(true)
		})
		return () => {
			isCurrent = false
		}
	}, [isLoaded, isReady, layout])

	return isReady
}
