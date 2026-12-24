import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { WICO_ANIMATIONS } from '../utils/wico-animations'

describe('WICO_ANIMATIONS', () => {
	for (const { name, frames } of WICO_ANIMATIONS) {
		it(`counts the square frames drawn in the ${name} sheet`, () => {
			const sheet = readFileSync(`src/assets/images/wico/${name}.webp`)
			const size = sheet.readUInt32LE(21)
			const width = (size & 0x3fff) + 1
			const height = ((size >> 14) & 0x3fff) + 1

			expect(sheet.toString('latin1', 12, 16)).toBe('VP8L')
			expect(width).toBe(frames * height)
		})
	}
})
