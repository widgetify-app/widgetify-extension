import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { BAR_OPEN_BOTTOM } from '../utils/bubble-anchor'

describe('the open bar offset used by the bubbles', () => {
	it('is the bottom class the bar really has when it is open', () => {
		const source = readFileSync('src/features/navbar/navbar.tsx', 'utf8')
		const match = source.match(/showNavbar\s*\?\s*'bottom-(\d+(?:\.\d+)?) scale-100'/)

		expect(match).not.toBeNull()
		expect(Number(match?.[1]) * 4).toBe(BAR_OPEN_BOTTOM)
	})
})
