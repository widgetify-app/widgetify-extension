import { describe, expect, it } from 'bun:test'
import {
	applyReminderChange,
	readPreferences,
	readReminders,
} from '@/services/notification-settings/read-notification-settings'

describe('readPreferences', () => {
	it('reads every field the server sends', () => {
		expect(
			readPreferences({
				data: {
					pushEnabled: false,
					mutedKinds: ['occasion.daily', 4],
					quietFrom: '23:00',
					quietTo: '07:00',
				},
			})
		).toEqual({
			pushEnabled: false,
			mutedKinds: ['occasion.daily'],
			quietFrom: '23:00',
			quietTo: '07:00',
		})
	})

	it('falls back to push on, nothing muted and no quiet hours', () => {
		expect(readPreferences(null)).toEqual({
			pushEnabled: true,
			mutedKinds: [],
			quietFrom: null,
			quietTo: null,
		})
		expect(readPreferences({ data: { quietFrom: '25:00' } }).quietFrom).toBeNull()
	})
})

describe('readReminders', () => {
	it('drops a row without a kind or a valid time', () => {
		expect(
			readReminders({
				data: {
					items: [
						{
							kind: 'mood.daily',
							enabled: false,
							time: '09:30',
							tz: 'Asia/Tehran',
						},
						{ kind: '', time: '09:00' },
						{ kind: 'x', time: '9am' },
					],
				},
			})
		).toEqual([
			{ kind: 'mood.daily', enabled: false, time: '09:30', tz: 'Asia/Tehran' },
		])
		expect(readReminders({ data: {} })).toEqual([])
	})
})

describe('applyReminderChange', () => {
	it('changes the matching row only', () => {
		const items = [
			{ kind: 'mood.daily', enabled: true, time: '09:00', tz: 'Asia/Tehran' },
			{ kind: 'other', enabled: true, time: '10:00', tz: 'Asia/Tehran' },
		]

		expect(applyReminderChange(items, 'mood.daily', { enabled: false })).toEqual([
			{ kind: 'mood.daily', enabled: false, time: '09:00', tz: 'Asia/Tehran' },
			items[1],
		])
	})

	it('adds a row the server does not have yet', () => {
		expect(applyReminderChange([], 'mood.daily', { enabled: false })).toEqual([
			{ kind: 'mood.daily', enabled: false, time: '09:00', tz: 'Asia/Tehran' },
		])
	})
})
