export type GiftStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'CLAIMED' | 'EXPIRED'

export type GiftVipEffect = 'SET' | 'EXTENDED' | 'ALREADY_PERMANENT' | 'NONE'

export type GiftClaimStatus =
	| 'CLAIMED'
	| 'ALREADY_CLAIMED'
	| 'NOT_AVAILABLE'
	| 'ENDED'
	| 'LIMIT_REACHED'
	| 'RETRY_LATER'

export interface GiftInstruction {
	text: string
	link: string | null
}

export interface GiftGrant {
	id: string
	coins: number
	proDays: number
	vipEffect: GiftVipEffect
	vipAfter: string | null
	grantedAt: string
}

export interface GiftInboxItem {
	programId: string
	kind: string
	status: GiftStatus
	repeat: 'ONCE' | 'DAILY'
	userTitle: string
	userMessage: string | null
	sourceLabel: string | null
	instruction: GiftInstruction | null
	coins: number
	proDays: number
	endsAt: string | null
	nextAt: string | null
	grant: GiftGrant | null
}

export interface GiftInbox {
	items: GiftInboxItem[]
	available: number
	fetchedAt?: number
}

export interface GiftClaimResult {
	programId: string
	status: GiftClaimStatus
	grant: GiftGrant | null
}
