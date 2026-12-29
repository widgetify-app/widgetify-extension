import { describe, expect, it } from 'bun:test'
import { buildMiniAppUrl } from '../utils/mini-app-url'

const BASE = {
	launchUrl: 'https://apps.example.test/start',
	theme: 'dark',
	fontFamily: 'Vazir',
}

describe('buildMiniAppUrl', () => {
	it('builds an https url with extension params and preserves existing query and hash', () => {
		const result = buildMiniAppUrl({
			...BASE,
			launchUrl: 'https://apps.example.test:8443/start?lang=fa#home',
		})

		expect(result).not.toBeNull()
		const url = new URL(result!)
		expect(url.origin).toBe('https://apps.example.test:8443')
		expect(url.pathname).toBe('/start')
		expect(url.hash).toBe('#home')
		expect(Object.fromEntries(url.searchParams)).toEqual({
			lang: 'fa',
			theme: 'dark',
			font: 'Vazir',
			referrer: 'EXTENSION',
			client: 'EXTENSION',
		})
	})

	it('allows http only on loopback hosts', () => {
		const allowed = [
			'http://localhost:3000/app',
			'http://127.0.0.1:8080/app',
			'http://[::1]:8080/app',
		]

		for (const launchUrl of allowed) {
			expect(buildMiniAppUrl({ ...BASE, launchUrl })).not.toBeNull()
		}
	})

	it('rejects non-loopback http, unsafe schemes, malformed urls and credentials', () => {
		const invalid = [
			'',
			'   ',
			'not-a-url',
			'/relative/path',
			'//evil.example/app',
			'http://apps.example.test/app',
			'http://localhost.evil.test/app',
			'https://user:pass@apps.example.test/app',
			'https://user@apps.example.test/app',
			'javascript:alert(1)',
			'data:text/html,<script>alert(1)</script>',
			'blob:https://apps.example.test/id',
			'file:///etc/passwd',
		]

		for (const launchUrl of invalid) {
			expect(buildMiniAppUrl({ ...BASE, launchUrl })).toBeNull()
		}
	})

	it('returns null for non-string runtime values', () => {
		expect(buildMiniAppUrl({ ...BASE, launchUrl: undefined as never })).toBeNull()
		expect(buildMiniAppUrl({ ...BASE, launchUrl: null as never })).toBeNull()
	})

	it('encodes theme and font with spaces and Persian letters once', () => {
		const result = buildMiniAppUrl({
			...BASE,
			theme: 'light theme',
			fontFamily: 'وزیر متن',
		})

		expect(result).not.toBeNull()
		expect(result!).not.toContain('%25')
		const parsed = new URL(result!)
		expect(parsed.searchParams.get('theme')).toBe('light theme')
		expect(parsed.searchParams.get('font')).toBe('وزیر متن')
	})

	it('overrides pre-existing extension query params', () => {
		const result = buildMiniAppUrl({
			...BASE,
			launchUrl:
				'https://apps.example.test/start?theme=old&font=old&referrer=WEB&client=WEB',
		})

		expect(result).not.toBeNull()
		const parsed = new URL(result!)
		expect(parsed.searchParams.get('theme')).toBe('dark')
		expect(parsed.searchParams.get('font')).toBe('Vazir')
		expect(parsed.searchParams.get('referrer')).toBe('EXTENSION')
		expect(parsed.searchParams.get('client')).toBe('EXTENSION')
	})
})
