import { describe, expect, it } from 'bun:test'
import {
	createVoiceRecognitionSession,
	type SpeechRecognitionErrorEventLike,
	type SpeechRecognitionLike,
	type SpeechRecognitionResultEventLike,
} from '../utils/voice-recognition-session'

interface FakeRecognition extends SpeechRecognitionLike {
	starts: number
	stops: number
	aborts: number
	failStart: boolean
	failStop: boolean
	failAbort: boolean
	emitStart: () => void
	emitResult: (event: SpeechRecognitionResultEventLike) => void
	emitError: (error: string) => void
	emitEnd: () => void
}

function createFakeRecognition(): FakeRecognition {
	const fake: FakeRecognition = {
		continuous: false,
		interimResults: false,
		lang: '',
		onstart: null,
		onresult: null,
		onerror: null,
		onend: null,
		starts: 0,
		stops: 0,
		aborts: 0,
		failStart: false,
		failStop: false,
		failAbort: false,
		start() {
			if (fake.failStart) throw new Error('start failed')
			fake.starts += 1
		},
		stop() {
			fake.stops += 1
			if (fake.failStop) throw new Error('stop failed')
		},
		abort() {
			fake.aborts += 1
			if (fake.failAbort) throw new Error('abort failed')
		},
		emitStart() {
			fake.onstart?.()
		},
		emitResult(event) {
			fake.onresult?.(event)
		},
		emitError(error) {
			const event: SpeechRecognitionErrorEventLike = { error }
			fake.onerror?.(event)
		},
		emitEnd() {
			fake.onend?.()
		},
	}

	return fake
}

function createHarness(overrides?: { failStart?: boolean }) {
	const created: FakeRecognition[] = []
	const events: string[] = []
	const results: Array<{ finalText: string; fullText: string }> = []
	const errors: string[] = []

	const session = createVoiceRecognitionSession({
		createRecognition: () => {
			const instance = createFakeRecognition()
			if (overrides?.failStart) instance.failStart = true
			created.push(instance)
			return instance
		},
		handlers: {
			onStart: () => events.push('start'),
			onResult: (finalText, fullText) => {
				events.push('result')
				results.push({ finalText, fullText })
			},
			onError: (error) => {
				events.push(`error:${error}`)
				errors.push(error)
			},
			onEnd: () => events.push('end'),
			onStartFailed: () => events.push('start-failed'),
		},
	})

	return { session, created, events, results, errors }
}

describe('createVoiceRecognitionSession', () => {
	it('aborts an in-flight session even before onstart fires', () => {
		const { session, created, events } = createHarness()

		session.start('fa-IR')
		session.abort()

		expect(created[0].starts).toBe(1)
		expect(created[0].aborts).toBe(1)
		expect(events).toEqual(['end'])
	})

	it('aborts an active session without depending on UI listening state', () => {
		const { session, created, events } = createHarness()

		session.start('fa-IR')
		created[0].emitStart()
		session.abort()

		expect(created[0].aborts).toBe(1)
		expect(events).toEqual(['start', 'end'])
	})

	it('detaches handlers on abort so late callbacks do not fire', () => {
		const { session, created, events, errors } = createHarness()

		session.start('fa-IR')
		const first = created[0]
		session.abort()

		first.emitStart()
		first.emitResult({
			resultIndex: 0,
			results: [{ isFinal: true, 0: { transcript: 'سلام' } }],
		})
		first.emitError('aborted')
		first.emitEnd()

		expect(events).toEqual(['end'])
		expect(errors).toEqual([])
	})

	it('stops gracefully once without aborting when the user presses stop', () => {
		const { session, created, events } = createHarness()

		session.start('fa-IR')
		created[0].emitStart()
		session.stop()
		session.stop()

		expect(created[0].stops).toBe(1)
		expect(created[0].aborts).toBe(0)
		expect(events).toEqual(['start'])

		created[0].emitEnd()
		expect(events).toEqual(['start', 'end'])
	})

	it('recreates the instance with the new language after aborting the old one', () => {
		const { session, created } = createHarness()

		session.start('fa-IR')
		const first = created[0]
		session.start('en-US')

		expect(first.aborts).toBe(1)
		expect(created).toHaveLength(2)
		expect(created[1].lang).toBe('en-US')
		expect(created[1].starts).toBe(1)
	})

	it('ignores duplicate start calls for the same active language', () => {
		const { session, created } = createHarness()

		session.start('fa-IR')
		session.start('fa-IR')

		expect(created).toHaveLength(1)
		expect(created[0].starts).toBe(1)
	})

	it('aborts and restarts cleanly when start is called after stop before onend', () => {
		const { session, created } = createHarness()

		session.start('fa-IR')
		session.stop()
		session.start('fa-IR')

		expect(created[0].stops).toBe(1)
		expect(created[0].aborts).toBe(1)
		expect(created).toHaveLength(2)
		expect(created[1].starts).toBe(1)
	})

	it('clears the broken instance when start throws synchronously so retry works', () => {
		const { session, created, events } = createHarness({ failStart: true })

		session.start('fa-IR')
		expect(events).toEqual(['start-failed'])

		session.start('fa-IR')
		expect(created).toHaveLength(2)
		expect(events).toEqual(['start-failed', 'start-failed'])
	})

	it('clears the instance when error fires and ignores a following onend', () => {
		const { session, created, events } = createHarness()

		session.start('fa-IR')
		created[0].emitStart()
		created[0].emitError('no-speech')
		created[0].emitEnd()

		expect(events).toEqual(['start', 'error:no-speech'])
	})

	it('combines final and interim transcripts from resultIndex onward', () => {
		const { session, created, results } = createHarness()

		session.start('fa-IR')
		created[0].emitResult({
			resultIndex: 1,
			results: [
				{ isFinal: true, 0: { transcript: 'قبلی' } },
				{ isFinal: true, 0: { transcript: 'سلام ' } },
				{ isFinal: false, 0: { transcript: 'دنیا' } },
			],
		})

		expect(results).toEqual([{ finalText: 'سلام ', fullText: 'سلام دنیا' }])
	})
})
