import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { WICO_ANIMATIONS } from '../utils/wico-animations'

describe('WICO_ANIMATIONS', () => {
	for (const { name, frames } of WICO_ANIMATIONS) {
		it(`counts the square frames drawn in the ${name} sheet`, () => {
			const sheet = readFileSync(`src/assets/images/wico/${name}.png`)

			expect(sheet.readUInt32BE(16)).toBe(frames * sheet.readUInt32BE(20))
		})
	}
})
