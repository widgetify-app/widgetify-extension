import { describe, expect, it } from 'bun:test'
import { createElement, Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { lazyView } from '@/common/utils/lazy-view'

const Greeting = ({ name }: { name: string }) => createElement('p', null, name)

function draw(View: ReturnType<typeof lazyView<{ name: string }>>) {
	return renderToString(
		createElement(
			Suspense,
			{ fallback: 'waiting' },
			createElement(View, { name: 'hello' })
		)
	)
}

describe('lazyView', () => {
	it('shows the placeholder while the code is not loaded', () => {
		const View = lazyView(async () => Greeting)

		expect(draw(View)).toContain('waiting')
	})

	it('draws at once, with no placeholder, after it was loaded ahead', async () => {
		const View = lazyView(async () => Greeting)

		await View.preload()

		expect(draw(View)).toContain('<p>hello</p>')
		expect(draw(View)).not.toContain('waiting')
	})

	it('loads the code once', async () => {
		let loads = 0
		const View = lazyView(async () => {
			loads += 1
			return Greeting
		})

		await Promise.all([View.preload(), View.preload()])
		await View.preload()

		expect(loads).toBe(1)
	})
})
