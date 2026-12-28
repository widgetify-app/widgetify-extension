import { describe, expect, it } from 'bun:test'
import {
	applyClaimResults,
	markFeaturedSeen,
	normalizeInbox,
	withoutFeatured,
} from '@/services/gifts/gifts-map'

const brand = {
	name: 'کافه دم',
	line: 'قهوه‌ی دوم مهمون ماست',
	link: 'https://cafedam.ir',
	iconUrl: 'https://cdn.example.com/icon.png',
	bannerUrl: 'https://cdn.example.com/banner.webp',
	bannerType: 'IMAGE',
	buttonColor: '#6b3f2a',
	buttonText: null,
}

function ad(programId: string, extra: object = {}) {
	return {
		programId,
		brand,
		gift: { coins: 50, state: 'AVAILABLE' },
		endsAt: null,
		...extra,
	}
}

function read(featured: unknown) {
	return normalizeInbox({ items: [], featured }).featured
}

describe('featured in the inbox', () => {
	it('is empty for an older server', () => {
		expect(normalizeInbox({ items: [] }).featured).toEqual([])
		expect(normalizeInbox(null).featured).toEqual([])
	})

	it('reads an ad', () => {
		expect(read([ad('a')])).toEqual([
			{
				programId: 'a',
				brand: { ...brand, bannerType: 'IMAGE' },
				gift: { coins: 50, state: 'AVAILABLE' },
				seenBefore: false,
			},
		])
	})

	it('knows an ad this person has seen before', () => {
		expect(read([ad('a', { seenBefore: true })])[0].seenBefore).toBe(true)
		expect(read([ad('a', { seenBefore: 'yes' })])[0].seenBefore).toBe(false)
	})

	it('marks one ad as seen in the stored server answer', () => {
		const raw = { items: [], featured: [ad('a'), ad('b')] }
		const marked = markFeaturedSeen(raw, 'a') as typeof raw

		expect(read(marked.featured).map((entry) => entry.seenBefore)).toEqual([
			true,
			false,
		])
	})

	it('leaves an answer it cannot read as it is', () => {
		expect(markFeaturedSeen(null, 'a')).toBeNull()
		expect(markFeaturedSeen({ items: [] }, 'a')).toEqual({ items: [] })
	})

	it('keeps an ad without a gift, and treats a broken gift as none', () => {
		expect(read([ad('a', { gift: null })])[0].gift).toBeNull()
		expect(
			read([ad('a', { gift: { coins: 0, state: 'AVAILABLE' } })])[0].gift
		).toBeNull()
		expect(read([ad('a', { gift: { coins: 5, state: 'NEW' } })])[0].gift).toBeNull()
	})

	it('drops an ad whose link is not https or whose media is not a web address', () => {
		for (const patch of [
			{ link: 'http://cafedam.ir' },
			{ link: 'javascript:alert(1)' },
			{ iconUrl: 'data:image/png;base64,AA' },
			{ name: ' ' },
		]) {
			expect(read([ad('a', { brand: { ...brand, ...patch } })])).toEqual([])
		}
	})

	it('keeps an ad without a usable banner, and shows it without one', () => {
		for (const patch of [
			{ bannerUrl: undefined, bannerType: undefined },
			{ bannerUrl: null, bannerType: null },
			{ bannerUrl: '' },
			{ bannerUrl: 'data:image/png;base64,AA' },
			{ bannerType: 'HTML' },
		]) {
			const [entry] = read([ad('a', { brand: { ...brand, ...patch } })])

			expect(entry.brand.bannerUrl).toBeNull()
			expect(entry.brand.bannerType).toBeNull()
		}
	})

	it('drops a colour that is not a hex colour', () => {
		const bad = { ...brand, buttonColor: 'red; background: url(x)' }

		expect(read([ad('a', { brand: bad })])[0].brand.buttonColor).toBeNull()
	})

	it('marks the gift claimed after a claim', () => {
		const inbox = normalizeInbox({ items: [], featured: [ad('a'), ad('b')] })
		const next = applyClaimResults(inbox, [
			{ programId: 'a', status: 'CLAIMED', grant: null },
		])

		expect(next.featured.map((entry) => entry.gift?.state)).toEqual([
			'CLAIMED',
			'AVAILABLE',
		])
	})

	it('removes a closed ad', () => {
		const inbox = normalizeInbox({ items: [], featured: [ad('a'), ad('b')] })

		expect(
			withoutFeatured(inbox, 'a').featured.map((entry) => entry.programId)
		).toEqual(['b'])
	})
})
