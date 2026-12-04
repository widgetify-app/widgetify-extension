import { getFromStorage, setToStorage, watchStorage } from '@/common/storage'
import { nowMs } from '@/common/utils/trusted-time'
import type { GiftInboxItem } from '@/services/gifts/gifts.interface'
import { dismissGifts, type GiftDismissals, normalizeDismissals } from './gift-card-rule'

interface GiftCardStoreState {
	dismissals: GiftDismissals | null
}

let state: GiftCardStoreState = { dismissals: null }
let started = false
const listeners = new Set<() => void>()

function update(next: Partial<GiftCardStoreState>) {
	state = { ...state, ...next }

	for (const listener of listeners) listener()
}

function start() {
	if (started) return

	started = true

	getFromStorage('giftsDismissed')
		.then((saved) => update({ dismissals: normalizeDismissals(saved) }))
		.catch(() => update({ dismissals: {} }))

	watchStorage('giftsDismissed', (value) =>
		update({ dismissals: normalizeDismissals(value) })
	)
}

export function subscribeGiftCard(listener: () => void): () => void {
	start()
	listeners.add(listener)

	return () => {
		listeners.delete(listener)
	}
}

export function getGiftCardState(): GiftCardStoreState {
	return state
}

export async function dismissGiftsInStore(programIds: string[], items: GiftInboxItem[]) {
	if (programIds.length === 0) return

	const saved = await getFromStorage('giftsDismissed').catch(() => null)
	const next = dismissGifts(normalizeDismissals(saved), programIds, nowMs(), items)

	update({ dismissals: next })
	await setToStorage('giftsDismissed', next).catch(() => undefined)
}
