import { describe, expect, it } from 'bun:test'
import { t } from '@/common/i18n'
import { nextWicoLine, wicoLines } from '../utils/wico-lines'

describe('wicoLines', () => {
	it('talks about snow only while Christmas is on', () => {
		const snowy = wicoLines(true).filter((key) => !wicoLines(false).includes(key))

		expect(wicoLines(false)).toContain('navbar.wico.line.name')
		expect(wicoLines(true)).toContain('navbar.wico.line.name')
		expect(snowy).toEqual(['navbar.wico.line.snow', 'navbar.wico.line.cold'])
	})

	it('keeps every line short enough for one row of the note', () => {
		for (const key of wicoLines(true)) expect(t(key).length).toBeLessThanOrEqual(26)
	})
})

describe('nextWicoLine', () => {
	const lines = wicoLines(false)

	it('can say every line', () => {
		const said = lines.map((_, index) =>
			nextWicoLine(lines, null, index / lines.length)
		)

		expect(said).toEqual(lines)
	})

	it('never says the same line twice in a row', () => {
		for (const last of lines) {
			for (const random of [0, 0.25, 0.5, 0.75, 0.999]) {
				expect(nextWicoLine(lines, last, random)).not.toBe(last)
			}
		}
	})
})
