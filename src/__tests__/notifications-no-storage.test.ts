import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { feedFromCopy } from '@/services/extension/notification-map'

const hook = readFileSync('src/services/extension/get-notifications.hook.ts', 'utf8')

const storeKeys = readFileSync('src/common/constants/store-keys.ts', 'utf8')

const MINUTE = 60_000

const feed = {
	items: [],
	surfaces: { inbox: [], island: null, dialog: null },
}

describe('notifications live on the server', () => {
	it('the hook writes only the short copy of the feed, never what was dismissed', () => {
		expect(hook.match(/setToStorage\('\w+'/g)).toEqual([
			"setToStorage('notificationsFeed'",
		])
		expect(hook).not.toContain("getFromStorage('inbox')")
		expect(hook).not.toContain('dismissed_notifications')
	})

	it('drops the copy before reading again after something was marked seen', () => {
		expect(hook).toMatch(
			/removeFromStorage\('notificationsFeed'\)\s+await queryClient\.invalidateQueries/
		)
	})

	it('has no storage key for the inbox or for dismissed notifications', () => {
		expect(storeKeys).not.toMatch(/\binbox\b/)
		expect(storeKeys).not.toContain('dismissed_notifications')
	})
})

describe('feedFromCopy', () => {
	it('uses a copy younger than five minutes', () => {
		expect(feedFromCopy({ value: feed, at: 0 }, 4 * MINUTE)).toEqual(feed)
	})

	it('ignores an old copy', () => {
		expect(feedFromCopy({ value: feed, at: 0 }, 5 * MINUTE)).toBeNull()
	})

	it('ignores a missing or broken copy', () => {
		expect(feedFromCopy(null, 0)).toBeNull()
		expect(feedFromCopy({ value: { items: [] }, at: 0 }, 0)).toBeNull()
		expect(feedFromCopy({ value: 'feed', at: 0 }, 0)).toBeNull()
	})
})
