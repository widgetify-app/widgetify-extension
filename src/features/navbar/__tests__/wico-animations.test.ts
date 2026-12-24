import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { wicoAnimations } from '../utils/wico-animations'

const winter = wicoAnimations(true)
const ordinary = wicoAnimations(false)
const names = (list: { name: string }[]) => list.map(({ name }) => name)

describe('wicoAnimations', () => {
	it('shows snow only while the Christmas switch is on', () => {
		expect(names(winter)).toEqual(['snowballs', 'ski'])
		expect(names(ordinary)).toEqual(['hello', 'dance'])
	})

	for (const { name, frames, order } of [...winter, ...ordinary]) {
		it(`counts the square frames drawn in the ${name} sheet`, () => {
			const sheet = readFileSync(`src/assets/images/wico/${name}.webp`)
			const size = sheet.readUInt32LE(21)
			const width = (size & 0x3fff) + 1
			const height = ((size >> 14) & 0x3fff) + 1

			expect(sheet.toString('latin1', 12, 16)).toBe('VP8L')
			expect(width).toBe(frames * height)
		})

		it(`plays every frame of ${name} and no other`, () => {
			expect([...new Set(order)].sort((a, b) => a - b)).toEqual(
				Array.from({ length: frames }, (_, index) => index)
			)
		})
	}
})
