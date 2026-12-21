import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'

const source = readFileSync('src/services/currency/get-currency-by-code.hook.ts', 'utf8')
const fetchOne = source.slice(source.indexOf('async function getCurrencyByCode'))

describe('a currency price request', () => {
	it("asks for a fresh copy, so a new tab never shows the worker's old one", () => {
		expect(fetchOne).toContain('FRESH_REQUEST')
	})

	it('does not let a caller opt out of the fresh copy', () => {
		expect(fetchOne).not.toMatch(/\bfresh\b/)
	})
})
