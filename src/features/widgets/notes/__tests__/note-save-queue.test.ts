import { describe, expect, it } from 'bun:test'
import type { FetchedNote } from '@/services/note/note.interface'
import { createNoteSaveQueue } from '../utils/note-save-queue'

const makeNote = (id: string, overrides: Partial<FetchedNote> = {}): FetchedNote => ({
	id,
	title: 'عنوان',
	body: 'متن',
	createdAt: 1,
	updatedAt: 1,
	...overrides,
})

describe('createNoteSaveQueue', () => {
	it('merges edits to multiple fields for the same note before save fires', () => {
		const queue = createNoteSaveQueue()

		queue.queue('n1', { title: 'عنوان جدید' })
		queue.queue('n1', { body: 'متن جدید' })
		queue.queue('n1', { priority: 'high' })

		const save = queue.beginSave('n1')
		expect(save).toEqual({
			id: 'n1',
			revision: 3,
			payload: {
				id: 'n1',
				title: 'عنوان جدید',
				body: 'متن جدید',
				priority: 'high',
			},
		})
		expect(queue.beginSave('n1')).toBeNull()
	})

	it('rejects a stale save response when a newer edit is queued or already bumped revision', () => {
		const queue = createNoteSaveQueue()

		queue.queue('n1', { body: 'نسخه اول' })
		const first = queue.beginSave('n1')!

		queue.queue('n1', { body: 'نسخه دوم' })
		expect(queue.finishSave('n1', first.revision)).toBe(false)

		const second = queue.beginSave('n1')!
		expect(queue.finishSave('n1', second.revision)).toBe(true)
	})

	it('ignores out-of-order completion when two saves for the same note overlap', () => {
		const queue = createNoteSaveQueue()

		queue.queue('n1', { title: 'اول' })
		const first = queue.beginSave('n1')!

		queue.queue('n1', { title: 'دوم' })
		const second = queue.beginSave('n1')!

		expect(queue.finishSave('n1', first.revision)).toBe(false)
		expect(queue.finishSave('n1', second.revision)).toBe(true)
	})

	it('cancels pending saves and ignores in-flight responses for deleted notes', () => {
		const queue = createNoteSaveQueue()

		queue.queue('n1', { title: 'قبل حذف' })
		const inFlight = queue.beginSave('n1')!
		queue.queue('n1', { body: 'ادیت لحظه آخر' })

		queue.markDeleting('n1')

		expect(queue.beginSave('n1')).toBeNull()
		expect(queue.queue('n1', { title: 'بعد حذف' })).toBe(false)
		expect(queue.finishSave('n1', inFlight.revision)).toBe(false)
	})

	it('allows edits again when deleting a note fails', () => {
		const queue = createNoteSaveQueue()

		queue.markDeleting('n1')
		expect(queue.queue('n1', { title: 'مسدود' })).toBe(false)

		queue.restoreAfterDeleteError('n1')
		expect(queue.queue('n1', { title: 'دوباره آزاد' })).toBe(true)
		expect(queue.beginSave('n1')?.payload).toEqual({
			id: 'n1',
			title: 'دوباره آزاد',
		})
	})

	it('keeps local dirty notes and hides deleted notes when merging a server sync', () => {
		const queue = createNoteSaveQueue()
		queue.queue('dirty', { title: 'تغییر محلی' })
		queue.markDeleting('removed')

		const incoming = [
			makeNote('clean', { title: 'سرور' }),
			makeNote('dirty', { title: 'قدیمی سرور' }),
			makeNote('removed', { title: 'هنوز روی سرور' }),
		]
		const local = [
			makeNote('clean', { title: 'محلی قدیمی' }),
			makeNote('dirty', { title: 'تغییر محلی' }),
		]

		expect(queue.mergeWithLocal(incoming, local)).toEqual([
			makeNote('clean', { title: 'سرور' }),
			makeNote('dirty', { title: 'تغییر محلی' }),
		])
	})

	it('ignores updates without saveable fields', () => {
		const queue = createNoteSaveQueue()

		expect(queue.queue('n1', { updatedAt: 999 })).toBe(false)
		expect(queue.beginSave('n1')).toBeNull()
	})
})
