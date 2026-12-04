import { useEffect, useState } from 'react'

export const OPEN_MODAL_SELECTOR = 'dialog[open]'

interface Searchable {
	querySelector(selector: string): unknown
}

export function hasOpenModal(root: Searchable): boolean {
	return root.querySelector(OPEN_MODAL_SELECTOR) !== null
}

export function useModalOpen(): boolean {
	const [open, setOpen] = useState(() => hasOpenModal(document))

	useEffect(() => {
		const check = () => setOpen(hasOpenModal(document))
		const attributes = new MutationObserver(check)
		const portals = new MutationObserver(check)

		attributes.observe(document.body, {
			subtree: true,
			attributes: true,
			attributeFilter: ['open'],
		})
		portals.observe(document.body, { childList: true })
		check()

		return () => {
			attributes.disconnect()
			portals.disconnect()
		}
	}, [])

	return open
}
