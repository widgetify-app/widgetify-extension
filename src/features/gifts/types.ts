import type { GiftDismissals } from './utils/gift-card-rule'

export type GiftSource = 'card' | 'modal' | 'settings'

declare module '@/common/constants/store-keys' {
	interface StorageKV {
		giftsDismissed: GiftDismissals
	}
}
