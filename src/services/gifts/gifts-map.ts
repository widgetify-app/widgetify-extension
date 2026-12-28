import type {
	FeaturedBannerType,
	FeaturedBrand,
	FeaturedGift,
	FeaturedGiftState,
	FeaturedItem,
	GiftClaimResult,
	GiftClaimStatus,
	GiftGrant,
	GiftInbox,
	GiftInboxItem,
	GiftInstruction,
	GiftStatus,
	GiftVipEffect,
} from './gifts.interface'

export const CLAIM_ALL_MAX = 30

const TITLE_MAX = 120
const MESSAGE_MAX = 1000
const SOURCE_MAX = 60
const INSTRUCTION_MAX = 300
const BRAND_LINE_MAX = 120
const BUTTON_TEXT_MAX = 30
const URL_MAX = 500
const HEX_COLOR = /^#[0-9a-f]{6}$/i
const WEB = ['https:', 'http:']

const BANNER_TYPES: readonly FeaturedBannerType[] = ['IMAGE', 'GIF', 'VIDEO']
const FEATURED_STATES: readonly FeaturedGiftState[] = ['AVAILABLE', 'CLAIMED', 'ENDED']

const STATUSES: readonly GiftStatus[] = ['AVAILABLE', 'UNAVAILABLE', 'CLAIMED', 'EXPIRED']
const VIP_EFFECTS: readonly GiftVipEffect[] = [
	'SET',
	'EXTENDED',
	'ALREADY_PERMANENT',
	'NONE',
]
const CLAIM_STATUSES: readonly GiftClaimStatus[] = [
	'CLAIMED',
	'ALREADY_CLAIMED',
	'NOT_AVAILABLE',
	'ENDED',
	'LIMIT_REACHED',
	'RETRY_LATER',
]

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown, max: number): string | null {
	if (typeof value !== 'string') return null

	const trimmed = value.trim()

	return trimmed ? trimmed.slice(0, max) : null
}

function amount(value: unknown): number {
	return typeof value === 'number' && Number.isFinite(value) && value > 0
		? Math.floor(value)
		: 0
}

function validDate(value: unknown): string | null {
	return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null
}

function readGrant(value: unknown): GiftGrant | null {
	if (!isRecord(value)) return null

	const id = text(value.id, 100)

	if (!id) return null

	const effect = VIP_EFFECTS.find((candidate) => candidate === value.vipEffect)

	return {
		id,
		coins: amount(value.coins),
		proDays: amount(value.proDays),
		vipEffect: effect ?? 'NONE',
		vipAfter: typeof value.vipAfter === 'string' ? value.vipAfter : null,
		grantedAt: typeof value.grantedAt === 'string' ? value.grantedAt : '',
	}
}

function readInstruction(value: unknown): GiftInstruction | null {
	if (!isRecord(value)) return null

	const instructionText = text(value.text, INSTRUCTION_MAX)

	if (!instructionText) return null

	return { text: instructionText, link: text(value.link, 300) }
}

function readItem(value: unknown): GiftInboxItem | null {
	if (!isRecord(value)) return null

	const programId = text(value.programId, 100)
	const status = STATUSES.find((candidate) => candidate === value.status)
	const userTitle = text(value.userTitle, TITLE_MAX)

	if (!programId || !status || !userTitle) return null

	return {
		programId,
		kind: typeof value.kind === 'string' ? value.kind : '',
		status,
		userTitle,
		userMessage: text(value.userMessage, MESSAGE_MAX),
		sourceLabel: text(value.sourceLabel, SOURCE_MAX),
		instruction: readInstruction(value.instruction),
		coins: amount(value.coins),
		proDays: amount(value.proDays),
		repeat: value.repeat === 'DAILY' ? 'DAILY' : 'ONCE',
		endsAt: validDate(value.endsAt),
		nextAt: validDate(value.nextAt),
		grant: readGrant(value.grant),
	}
}

function webUrl(value: unknown, protocols: readonly string[]): string | null {
	const url = text(value, URL_MAX)

	if (!url) return null

	try {
		return protocols.includes(new URL(url).protocol) ? url : null
	} catch {
		return null
	}
}

function readBrand(value: unknown): FeaturedBrand | null {
	if (!isRecord(value)) return null

	const name = text(value.name, SOURCE_MAX)
	const line = text(value.line, BRAND_LINE_MAX)
	const link = webUrl(value.link, ['https:'])
	const iconUrl = webUrl(value.iconUrl, WEB)
	const bannerUrl = webUrl(value.bannerUrl, WEB)
	const bannerType = BANNER_TYPES.find((candidate) => candidate === value.bannerType)

	if (!name || !line || !link || !iconUrl) return null

	const color = value.buttonColor

	return {
		name,
		line,
		link,
		iconUrl,
		bannerUrl: bannerType ? bannerUrl : null,
		bannerType: bannerUrl ? (bannerType ?? null) : null,
		buttonColor: typeof color === 'string' && HEX_COLOR.test(color) ? color : null,
		buttonText: text(value.buttonText, BUTTON_TEXT_MAX),
	}
}

function readFeaturedGift(value: unknown): FeaturedGift | null {
	if (!isRecord(value)) return null

	const coins = amount(value.coins)
	const state = FEATURED_STATES.find((candidate) => candidate === value.state)

	return coins && state ? { coins, state } : null
}

function readFeatured(value: unknown): FeaturedItem[] {
	if (!Array.isArray(value)) return []

	return value.flatMap((entry) => {
		if (!isRecord(entry)) return []

		const programId = text(entry.programId, 100)
		const brand = readBrand(entry.brand)

		if (!programId || !brand) return []

		const gift = readFeaturedGift(entry.gift)

		return [{ programId, brand, gift, seenBefore: entry.seenBefore === true }]
	})
}

export function markFeaturedSeen(raw: unknown, programId: string): unknown {
	if (!isRecord(raw) || !Array.isArray(raw.featured)) return raw

	const featured = raw.featured.map((entry) =>
		isRecord(entry) && entry.programId === programId
			? { ...entry, seenBefore: true }
			: entry
	)

	return { ...raw, featured }
}

function countAvailable(items: GiftInboxItem[]): number {
	return items.filter((entry) => entry.status === 'AVAILABLE').length
}

export function normalizeInbox(raw: unknown): GiftInbox {
	const rawItems = isRecord(raw) && Array.isArray(raw.items) ? raw.items : []
	const seen = new Set<string>()
	const items: GiftInboxItem[] = []

	for (const entry of rawItems) {
		const parsed = readItem(entry)

		if (!parsed || seen.has(parsed.programId)) continue

		seen.add(parsed.programId)
		items.push(parsed)
	}

	const featured = readFeatured(isRecord(raw) ? raw.featured : null)

	return { items, available: countAvailable(items), featured }
}

export function withoutFeatured(inbox: GiftInbox, programId: string): GiftInbox {
	const featured = inbox.featured.filter((entry) => entry.programId !== programId)

	return { ...inbox, featured }
}

export function claimFailureFromHttp(
	status: number | undefined
): Exclude<GiftClaimStatus, 'CLAIMED' | 'ALREADY_CLAIMED'> {
	if (status === 404) return 'NOT_AVAILABLE'
	if (status === 410) return 'ENDED'
	if (status === 409) return 'LIMIT_REACHED'

	return 'RETRY_LATER'
}

export function chunkIds(ids: string[]): string[][] {
	const unique = [...new Set(ids)]
	const chunks: string[][] = []

	for (let start = 0; start < unique.length; start += CLAIM_ALL_MAX) {
		chunks.push(unique.slice(start, start + CLAIM_ALL_MAX))
	}

	return chunks
}

export function normalizeClaimAll(raw: unknown, requested: string[]): GiftClaimResult[] {
	const answered = new Map<string, GiftClaimResult>()
	const rawItems = isRecord(raw) && Array.isArray(raw.items) ? raw.items : []

	for (const entry of rawItems) {
		if (!isRecord(entry) || typeof entry.programId !== 'string') continue

		const status = CLAIM_STATUSES.find((candidate) => candidate === entry.status)

		if (!status) continue

		answered.set(entry.programId, {
			programId: entry.programId,
			status,
			grant: readGrant(entry.grant),
		})
	}

	return requested.map(
		(programId) =>
			answered.get(programId) ?? { programId, status: 'RETRY_LATER', grant: null }
	)
}

export function normalizeSingleClaim(raw: unknown, programId: string): GiftClaimResult {
	const answer = isRecord(raw) ? raw : {}

	return {
		programId,
		status: answer.created === false ? 'ALREADY_CLAIMED' : 'CLAIMED',
		grant: readGrant(answer.grant),
	}
}

export function applyClaimResults(
	inbox: GiftInbox,
	results: GiftClaimResult[]
): GiftInbox {
	const claimed = new Map(
		results
			.filter(
				(entry) =>
					entry.status === 'CLAIMED' || entry.status === 'ALREADY_CLAIMED'
			)
			.map((entry) => [entry.programId, entry.grant])
	)

	const items = inbox.items.map((entry) =>
		claimed.has(entry.programId)
			? {
					...entry,
					status: 'CLAIMED' as const,
					grant: claimed.get(entry.programId) ?? entry.grant,
				}
			: entry
	)

	const featured = inbox.featured.map((entry) =>
		entry.gift && claimed.has(entry.programId)
			? { ...entry, gift: { ...entry.gift, state: 'CLAIMED' as const } }
			: entry
	)

	return { ...inbox, items, available: countAvailable(items), featured }
}

export function needsInboxRefresh(
	inbox: GiftInbox | undefined,
	results: GiftClaimResult[]
): boolean {
	return results.some(
		(entry) =>
			entry.status !== 'CLAIMED' ||
			!inbox ||
			inbox.items.find((candidate) => candidate.programId === entry.programId)
				?.repeat === 'DAILY'
	)
}
