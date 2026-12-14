import { useSyncExternalStore } from 'react'

function subscribe(listener: () => void) {
	document.addEventListener('visibilitychange', listener)

	return () => document.removeEventListener('visibilitychange', listener)
}

function isVisible() {
	return document.visibilityState === 'visible'
}

export function useTabVisible(): boolean {
	return useSyncExternalStore(subscribe, isVisible)
}
