import { describe, expect, it } from 'bun:test'
import { signInPause } from '@/hooks/use-sign-in-pause'

const fresh = { signIns: 1, waitedFor: 0, modalOpen: false }

describe('signInPause', () => {
	it('does not hold anything back for someone who was already signed in', () => {
		expect(signInPause({ ...fresh, signIns: 0 })).toBe('over')
		expect(signInPause({ ...fresh, signIns: 0, modalOpen: true })).toBe('over')
	})

	it('counts down after a sign in once no window covers the page', () => {
		expect(signInPause(fresh)).toBe('counting')
		expect(signInPause({ ...fresh, modalOpen: true })).toBe('held')
	})

	it('stays over once the wait is done', () => {
		expect(signInPause({ ...fresh, waitedFor: 1 })).toBe('over')
		expect(signInPause({ ...fresh, waitedFor: 1, modalOpen: true })).toBe('over')
	})

	it('starts again after the next sign in', () => {
		expect(signInPause({ ...fresh, signIns: 2, waitedFor: 1 })).toBe('counting')
	})
})
