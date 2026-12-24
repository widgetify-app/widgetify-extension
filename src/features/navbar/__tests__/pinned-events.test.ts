import { describe, expect, it } from 'bun:test'
import jalaliMoment from 'jalali-moment'
import { pinnedTitles } from '../utils/pinned-events'

jalaliMoment.locale('en')

const event = (title: string, month: number, day: number, isPinned: boolean) => ({
	title,
	month,
	day,
	isPinned,
	isHoliday: false,
	icon: null,
})

const events = {
	shamsiEvents: [event(' shamsi ', 12, 5, true), event('not pinned', 12, 5, false)],
	hijriEvents: [],
	gregorianEvents: [event('gregorian', 2, 24, true), event('other day', 2, 25, true)],
}

describe('pinnedTitles', () => {
	it('lists only the pinned events of the day, the Persian calendar first', () => {
		const date = jalaliMoment.from('1405/12/05', 'fa', 'YYYY/MM/DD')

		expect(pinnedTitles(events, date)).toEqual(['shamsi', 'gregorian'])
	})

	it('leaves out a pinned event without a title', () => {
		const date = jalaliMoment.from('1405/12/05', 'fa', 'YYYY/MM/DD')
		const blank = { ...events, shamsiEvents: [event('  ', 12, 5, true)] }

		expect(pinnedTitles(blank, date)).toEqual(['gregorian'])
	})

	it('is empty on a day with nothing pinned', () => {
		const date = jalaliMoment.from('1405/12/20', 'fa', 'YYYY/MM/DD')

		expect(pinnedTitles(events, date)).toEqual([])
	})
})
