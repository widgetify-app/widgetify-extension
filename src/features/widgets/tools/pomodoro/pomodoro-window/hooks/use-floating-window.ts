import { useEffect, useState } from 'react'
import { hostPomodoroWindow } from '../../utils/pomodoro-window'

interface DocumentPictureInPicture {
	window: Window | null
	requestWindow(size: { width: number; height: number }): Promise<Window>
}

const SIZE = { width: 280, height: 88 }

const pictureInPicture = () =>
	(window as unknown as { documentPictureInPicture: DocumentPictureInPicture })
		.documentPictureInPicture

async function hideHost() {
	const host = await browser.windows.getCurrent()
	if (host.id !== undefined) {
		await browser.windows.update(host.id, { state: 'minimized' })
	}
}

function copyLook(target: Document) {
	const root = document.documentElement
	for (const { name, value } of Array.from(root.attributes)) {
		target.documentElement.setAttribute(name, value)
	}
	target.dir = 'rtl'
	target.body.style.cssText = document.body.style.cssText
	target.body.className = document.body.className
	target.head.replaceChildren(
		...Array.from(document.querySelectorAll('link[rel="stylesheet"], style')).map(
			(node) => {
				const copy = target.importNode(node, true)
				if (node instanceof HTMLLinkElement) {
					;(copy as HTMLLinkElement).href = node.href
				}
				return copy
			}
		)
	)
}

export function useFloatingWindow() {
	const [floating, setFloating] = useState<Window | null>(null)

	useEffect(
		() =>
			hostPomodoroWindow(async () => {
				if (pictureInPicture().window) return true

				try {
					const opened = await pictureInPicture().requestWindow(SIZE)
					copyLook(opened.document)
					opened.addEventListener('pagehide', () => window.close())
					setFloating(opened)
					await hideHost()
					return true
				} catch {
					window.close()
					return false
				}
			}),
		[]
	)

	useEffect(() => {
		if (!floating) return
		const observer = new MutationObserver(() => copyLook(floating.document))
		observer.observe(document.documentElement, { attributes: true })
		observer.observe(document.body, { attributes: true })
		observer.observe(document.head, { childList: true, subtree: true })
		return () => observer.disconnect()
	}, [floating])

	return floating
}
