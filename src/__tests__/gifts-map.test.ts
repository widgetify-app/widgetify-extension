import { describe, expect, it } from 'bun:test'
import {
	applyClaimResults,
	CLAIM_ALL_MAX,
	chunkIds,
	claimFailureFromHttp,
	normalizeClaimAll,
	normalizeInbox,
	needsInboxRefresh,
	normalizeSingleClaim,
} from '@/services/gifts/gifts-map'
import type { GiftClaimResult, GiftInbox } from '@/services/gifts/gifts.interface'

const grant = {
	id: 'g1',
	coins: 200,
	proDays: 0,
	vipEffect: 'NONE',
	vipAfter: null,
	grantedAt: '2026-12-03T10:00:00.000Z',
}

function item(programId: string, status = 'AVAILABLE', extra: object = {}) {
	return {
		programId,
		kind: 'CAMPAIGN',
		status,
		userTitle: 'title',
		userMessage: null,
		sourceLabel: null,
		instruction: null,
		coins: 200,
		proDays: 0,
		endsAt: '2026-12-10T00:00:00.000Z',
		grant: null,
		...extra,
	}
}

describe('normalizeInbox', () => {
	it('returns an empty inbox for anything that is not an inbox', () => {
		expect(normalizeInbox(null)).toEqual({ items: [], available: 0, featured: [] })
		expect(normalizeInbox(undefined)).toEqual({
			items: [],
			available: 0,
			featured: [],
		})
		expect(normalizeInbox('x')).toEqual({ items: [], available: 0, featured: [] })
		expect(normalizeInbox({ items: 'x' })).toEqual({
			items: [],
			available: 0,
			featured: [],
		})
		expect(normalizeInbox({ items: [] })).toEqual({
			items: [],
			available: 0,
			featured: [],
		})
	})

	it('counts available itself and ignores the count the server sends', () => {
		const inbox = normalizeInbox({
			items: [item('a'), item('b', 'CLAIMED'), item('c')],
			available: 99,
		})

		expect(inbox.items.map((entry) => entry.programId)).toEqual(['a', 'b', 'c'])
		expect(inbox.available).toBe(2)
	})

	it('drops entries it cannot show and repeated programs', () => {
		const inbox = normalizeInbox({
			items: [
				item('a'),
				item('a', 'CLAIMED'),
				item(''),
				{ ...item('b'), status: 'NOPE' },
				{ ...item('c'), userTitle: '' },
				{ ...item('d'), userTitle: 5 },
				null,
				7,
			],
		})

		expect(inbox.items.map((entry) => entry.programId)).toEqual(['a'])
		expect(inbox.items[0].status).toBe('AVAILABLE')
	})

	it('cuts the texts at the limits the server promises', () => {
		const inbox = normalizeInbox({
			items: [
				item('a', 'AVAILABLE', {
					userTitle: 't'.repeat(200),
					userMessage: 'm'.repeat(1500),
					sourceLabel: 's'.repeat(100),
					instruction: { text: 'i'.repeat(400), link: '/market' },
				}),
			],
		})
		const [first] = inbox.items

		expect(first.userTitle).toHaveLength(120)
		expect(first.userMessage).toHaveLength(1000)
		expect(first.sourceLabel).toHaveLength(60)
		expect(first.instruction?.text).toHaveLength(300)
		expect(first.instruction?.link).toBe('/market')
	})

	it('turns empty or wrong optional fields into null', () => {
		const inbox = normalizeInbox({
			items: [
				item('a', 'AVAILABLE', {
					userMessage: '   ',
					sourceLabel: 4,
					instruction: { text: '', link: '/market' },
				}),
				item('b', 'AVAILABLE', { instruction: { text: 'x', link: '  ' } }),
				item('c', 'AVAILABLE', { instruction: 'x' }),
			],
		})

		expect(inbox.items[0].userMessage).toBeNull()
		expect(inbox.items[0].sourceLabel).toBeNull()
		expect(inbox.items[0].instruction).toBeNull()
		expect(inbox.items[1].instruction).toEqual({ text: 'x', link: null })
		expect(inbox.items[2].instruction).toBeNull()
	})

	it('keeps rewards as whole numbers that are never negative', () => {
		const inbox = normalizeInbox({
			items: [
				item('a', 'AVAILABLE', { coins: 12.9, proDays: -3 }),
				item('b', 'AVAILABLE', { coins: '5', proDays: Number.NaN }),
			],
		})

		expect(inbox.items[0]).toMatchObject({ coins: 12, proDays: 0 })
		expect(inbox.items[1]).toMatchObject({ coins: 0, proDays: 0 })
	})

	it('reads the grant of a claimed gift and falls back to NONE for an unknown effect', () => {
		const inbox = normalizeInbox({
			items: [
				item('a', 'CLAIMED', {
					grant: { ...grant, vipEffect: 'SET', proDays: 7 },
				}),
				item('b', 'CLAIMED', { grant: { ...grant, vipEffect: 'WHAT' } }),
				item('c', 'CLAIMED', { grant: { coins: 1 } }),
			],
		})

		expect(inbox.items[0].grant).toMatchObject({ vipEffect: 'SET', proDays: 7 })
		expect(inbox.items[1].grant?.vipEffect).toBe('NONE')
		expect(inbox.items[2].grant).toBeNull()
	})
})

describe('normalizeInbox, daily gifts', () => {
	it('reads a daily gift with no end and the start of the next day', () => {
		const [first] = normalizeInbox({
			items: [
				item('a', 'CLAIMED', {
					repeat: 'DAILY',
					endsAt: null,
					nextAt: '2026-12-04T20:30:00.000Z',
					grant,
				}),
			],
		}).items

		expect(first).toMatchObject({
			repeat: 'DAILY',
			endsAt: null,
			nextAt: '2026-12-04T20:30:00.000Z',
		})
	})

	it('treats a missing or unknown repeat as once', () => {
		const items = normalizeInbox({
			items: [
				item('a'),
				item('b', 'AVAILABLE', { repeat: 'WEEKLY' }),
				item('c', 'AVAILABLE', { repeat: 5 }),
			],
		}).items

		expect(items.map((entry) => entry.repeat)).toEqual(['ONCE', 'ONCE', 'ONCE'])
	})

	it('reads a null, missing or invalid end as no end', () => {
		const items = normalizeInbox({
			items: [
				item('a', 'AVAILABLE', { endsAt: null }),
				item('b', 'AVAILABLE', { endsAt: 'not a date' }),
				item('c', 'AVAILABLE', { endsAt: 5 }),
				{ ...item('d'), endsAt: undefined },
			],
		}).items

		expect(items.map((entry) => entry.endsAt)).toEqual([null, null, null, null])
	})

	it('reads a null, missing or invalid next time as null', () => {
		const items = normalizeInbox({
			items: [
				item('a'),
				item('b', 'AVAILABLE', { nextAt: 'nope' }),
				item('c', 'AVAILABLE', { nextAt: null }),
			],
		}).items

		expect(items.map((entry) => entry.nextAt)).toEqual([null, null, null])
	})
})

describe('claimFailureFromHttp', () => {
	it('maps the answers the server documents', () => {
		expect(claimFailureFromHttp(404)).toBe('NOT_AVAILABLE')
		expect(claimFailureFromHttp(410)).toBe('ENDED')
		expect(claimFailureFromHttp(409)).toBe('LIMIT_REACHED')
		expect(claimFailureFromHttp(503)).toBe('RETRY_LATER')
	})

	it('asks to try later for every other status and for no answer at all', () => {
		for (const status of [400, 401, 403, 408, 429, 500, 502, 504, 0, 200]) {
			expect(claimFailureFromHttp(status)).toBe('RETRY_LATER')
		}
		expect(claimFailureFromHttp(undefined)).toBe('RETRY_LATER')
	})
})

describe('chunkIds', () => {
	it('keeps the limit of one request at 30', () => {
		expect(CLAIM_ALL_MAX).toBe(30)
	})

	it('returns nothing for nothing', () => {
		expect(chunkIds([])).toEqual([])
	})

	it('keeps 30 ids in one request', () => {
		const ids = Array.from({ length: 30 }, (_, index) => `id${index}`)

		expect(chunkIds(ids)).toEqual([ids])
	})

	it('splits 31 ids into 30 and 1, in order', () => {
		const ids = Array.from({ length: 31 }, (_, index) => `id${index}`)
		const chunks = chunkIds(ids)

		expect(chunks.map((chunk) => chunk.length)).toEqual([30, 1])
		expect(chunks.flat()).toEqual(ids)
	})

	it('splits 61 ids into three requests', () => {
		const ids = Array.from({ length: 61 }, (_, index) => `id${index}`)

		expect(chunkIds(ids).map((chunk) => chunk.length)).toEqual([30, 30, 1])
	})

	it('drops repeated ids so the server never sees a duplicate', () => {
		expect(chunkIds(['a', 'b', 'a'])).toEqual([['a', 'b']])
	})
})

describe('normalizeClaimAll', () => {
	it('keeps the six statuses the server can answer with', () => {
		const statuses = [
			'CLAIMED',
			'ALREADY_CLAIMED',
			'NOT_AVAILABLE',
			'ENDED',
			'LIMIT_REACHED',
			'RETRY_LATER',
		]
		const ids = statuses.map((_, index) => `p${index}`)
		const results = normalizeClaimAll(
			{
				items: statuses.map((status, index) => ({
					programId: ids[index],
					status,
					grant: index < 2 ? grant : null,
				})),
			},
			ids
		)

		expect(results.map((entry) => entry.status)).toEqual(statuses)
		expect(results[0].grant?.coins).toBe(200)
		expect(results[2].grant).toBeNull()
	})

	it('answers RETRY_LATER for an id the server left out or named wrongly', () => {
		const results = normalizeClaimAll(
			{
				items: [
					{ programId: 'a', status: 'CLAIMED', grant },
					{ programId: 'b', status: 'SURPRISE', grant: null },
					{ programId: 'zzz', status: 'CLAIMED', grant },
				],
			},
			['a', 'b', 'c']
		)

		expect(results).toMatchObject([
			{ programId: 'a', status: 'CLAIMED' },
			{ programId: 'b', status: 'RETRY_LATER', grant: null },
			{ programId: 'c', status: 'RETRY_LATER', grant: null },
		])
	})

	it('answers RETRY_LATER for everything when the body is not an answer', () => {
		expect(normalizeClaimAll(null, ['a', 'b']).map((entry) => entry.status)).toEqual([
			'RETRY_LATER',
			'RETRY_LATER',
		])
	})

	it('keeps a claimed status even when the grant is missing', () => {
		const [result] = normalizeClaimAll(
			{ items: [{ programId: 'a', status: 'CLAIMED', grant: null }] },
			['a']
		)

		expect(result).toEqual({ programId: 'a', status: 'CLAIMED', grant: null })
	})
})

describe('normalizeSingleClaim', () => {
	it('reads a new claim with its grant', () => {
		const result = normalizeSingleClaim({ grant, created: true }, 'a')

		expect(result.status).toBe('CLAIMED')
		expect(result.grant?.coins).toBe(200)
	})

	it('reads a claim that was made before as already claimed', () => {
		expect(normalizeSingleClaim({ grant, created: false }, 'a').status).toBe(
			'ALREADY_CLAIMED'
		)
	})

	it('still counts a success with a strange body as a claim without a grant', () => {
		expect(normalizeSingleClaim(null, 'a')).toEqual({
			programId: 'a',
			status: 'CLAIMED',
			grant: null,
		})
	})
})

describe('applyClaimResults', () => {
	const inbox: GiftInbox = {
		items: normalizeInbox({ items: [item('a'), item('b'), item('c', 'CLAIMED')] })
			.items,
		available: 2,
		featured: [],
	}

	it('moves a claimed gift into the claimed state with its grant and recounts', () => {
		const next = applyClaimResults(inbox, [
			{
				programId: 'a',
				status: 'CLAIMED',
				grant: normalizeClaimAll(
					{ items: [{ programId: 'a', status: 'CLAIMED', grant }] },
					['a']
				)[0].grant,
			},
		])

		expect(next.items[0]).toMatchObject({ status: 'CLAIMED' })
		expect(next.items[0].grant?.coins).toBe(200)
		expect(next.available).toBe(1)
		expect(inbox.available).toBe(2)
		expect(inbox.items[0].status).toBe('AVAILABLE')
	})

	it('treats an already claimed answer like a claim', () => {
		const results: GiftClaimResult[] = [
			{
				programId: 'b',
				status: 'ALREADY_CLAIMED',
				grant: normalizeClaimAll(
					{ items: [{ programId: 'b', status: 'ALREADY_CLAIMED', grant }] },
					['b']
				)[0].grant,
			},
		]

		expect(applyClaimResults(inbox, results).items[1].status).toBe('CLAIMED')
	})

	it('leaves a refused or unknown gift as it was', () => {
		const next = applyClaimResults(inbox, [
			{ programId: 'a', status: 'LIMIT_REACHED', grant: null },
			{ programId: 'nope', status: 'CLAIMED', grant: null },
		])

		expect(next.items.map((entry) => entry.status)).toEqual([
			'AVAILABLE',
			'AVAILABLE',
			'CLAIMED',
		])
		expect(next.available).toBe(2)
	})
})

describe('needsInboxRefresh', () => {
	const inbox: GiftInbox = {
		items: normalizeInbox({
			items: [
				item('once'),
				item('day', 'AVAILABLE', { repeat: 'DAILY', endsAt: null }),
			],
		}).items,
		available: 2,
		featured: [],
	}

	it('asks for a refetch after a daily gift was claimed, to learn its next time', () => {
		expect(
			needsInboxRefresh(inbox, [
				{ programId: 'day', status: 'CLAIMED', grant: null },
			])
		).toBe(true)
	})

	it('does not ask after a once gift was claimed', () => {
		expect(
			needsInboxRefresh(inbox, [
				{ programId: 'once', status: 'CLAIMED', grant: null },
			])
		).toBe(false)
	})

	it('asks after any answer that is not a claim', () => {
		expect(
			needsInboxRefresh(inbox, [
				{ programId: 'once', status: 'LIMIT_REACHED', grant: null },
			])
		).toBe(true)
		expect(
			needsInboxRefresh(inbox, [
				{ programId: 'once', status: 'ALREADY_CLAIMED', grant: null },
			])
		).toBe(true)
	})

	it('asks when the inbox is not cached at all', () => {
		expect(
			needsInboxRefresh(undefined, [
				{ programId: 'day', status: 'CLAIMED', grant: null },
			])
		).toBe(true)
	})
})
