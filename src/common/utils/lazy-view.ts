import { type ComponentType, createElement, lazy, useState } from 'react'
import { whenIdle } from './when-idle'

export function lazyView<P extends object>(load: () => Promise<ComponentType<P>>) {
	let loaded: ComponentType<P> | undefined
	let loading: Promise<ComponentType<P>> | undefined

	const preload = () => {
		loading ??= load().then((component) => {
			loaded = component
			return component
		})
		return loading
	}

	const Deferred = lazy(() => preload().then((component) => ({ default: component })))

	function View(props: P) {
		const [Chosen] = useState<ComponentType<P>>(() => loaded ?? Deferred)
		return createElement(Chosen, props)
	}

	View.preload = preload
	return View
}

export function preloadWhenIdle(views: { preload: () => Promise<unknown> }[]) {
	void whenIdle().then(() => Promise.allSettled(views.map((view) => view.preload())))
}
