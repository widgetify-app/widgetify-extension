import { describe, expect, it } from 'bun:test'
import {
	clockText,
	isMoodReminderOn,
	isOccasionOn,
	isQuietOn,
	occasionChange,
	quietChange,
} from '../utils/notification-options'

describe('occasions', () => {
	it('is on unless the occasion kind is muted', () => {
		expect(isOccasionOn({ mutedKinds: [] })).toBe(true)
		expect(isOccasionOn({ mutedKinds: ['occasion.daily'] })).toBe(false)
	})

	it('mutes and unmutes only the occasion kind', () => {
		expect(occasionChange({ mutedKinds: ['friends.request'] }, false)).toEqual({
			mutedKinds: ['friends.request', 'occasion.daily'],
		})
		expect(
			occasionChange({ mutedKinds: ['occasion.daily', 'friends.request'] }, true)
		).toEqual({ mutedKinds: ['friends.request'] })
	})
})

describe('quiet hours', () => {
	it('is on only when both ends are set', () => {
		expect(isQuietOn({ quietFrom: '23:00', quietTo: '07:00' })).toBe(true)
		expect(isQuietOn({ quietFrom: null, quietTo: '07:00' })).toBe(false)
	})

	it('turns on with the default range and off with no range', () => {
		expect(quietChange(true)).toEqual({ quietFrom: '23:00', quietTo: '07:00' })
		expect(quietChange(false)).toEqual({ quietFrom: null, quietTo: null })
	})

	it('writes a clock in Persian digits without the leading zero', () => {
		expect(clockText('07:00')).toBe('۷:۰۰')
		expect(clockText('23:30')).toBe('۲۳:۳۰')
	})
})

describe('mood reminder', () => {
	it('is on when the server has no row for it yet', () => {
		expect(isMoodReminderOn([])).toBe(true)
	})

	it('follows the server row', () => {
		expect(
			isMoodReminderOn([
				{ kind: 'mood.daily', enabled: false, time: '09:00', tz: 'Asia/Tehran' },
			])
		).toBe(false)
	})
})
