import type {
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

	return { items, available: countAvailable(items) }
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

	return { items, available: countAvailable(items) }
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
