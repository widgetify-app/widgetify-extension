export interface SpeechRecognitionResultEventLike {
	resultIndex: number
	results: ArrayLike<{
		isFinal: boolean
		0: { transcript: string }
	}>
}

export interface SpeechRecognitionErrorEventLike {
	error: string
}

export interface SpeechRecognitionLike {
	continuous: boolean
	interimResults: boolean
	lang: string
	onstart: (() => void) | null
	onresult: ((event: SpeechRecognitionResultEventLike) => void) | null
	onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
	onend: (() => void) | null
	start: () => void
	stop: () => void
	abort: () => void
}

interface VoiceSessionHandlers {
	onStart: () => void
	onResult: (finalTranscript: string, fullTranscript: string) => void
	onError: (error: string) => void
	onEnd: () => void
	onStartFailed: () => void
}

interface VoiceSessionOptions {
	createRecognition: () => SpeechRecognitionLike | null
	handlers: VoiceSessionHandlers
}

export function createVoiceRecognitionSession({
	createRecognition,
	handlers,
}: VoiceSessionOptions) {
	let recognition: SpeechRecognitionLike | null = null
	let activeLanguage: string | null = null
	let isActive = false

	const detach = (instance: SpeechRecognitionLike) => {
		instance.onstart = null
		instance.onresult = null
		instance.onerror = null
		instance.onend = null
	}

	const clearCurrent = (instance: SpeechRecognitionLike) => {
		if (recognition !== instance) return
		detach(instance)
		recognition = null
		activeLanguage = null
		isActive = false
	}

	const abort = () => {
		const current = recognition
		if (!current) return
		clearCurrent(current)
		try {
			current.abort()
		} catch {}
		handlers.onEnd()
	}

	const stop = () => {
		const current = recognition
		if (!current || !isActive) return
		isActive = false
		try {
			current.stop()
		} catch {
			clearCurrent(current)
			handlers.onEnd()
		}
	}

	const start = (language: string) => {
		if (recognition && isActive && activeLanguage === language) return
		if (recognition) abort()

		const next = createRecognition()
		if (!next) return

		next.continuous = true
		next.interimResults = true
		next.lang = language

		next.onstart = () => {
			if (recognition !== next) return
			handlers.onStart()
		}

		next.onresult = (event) => {
			if (recognition !== next) return
			let finalTranscript = ''
			let interimTranscript = ''

			for (let i = event.resultIndex; i < event.results.length; i++) {
				const transcript = event.results[i][0].transcript
				if (event.results[i].isFinal) {
					finalTranscript += transcript
				} else {
					interimTranscript += transcript
				}
			}

			handlers.onResult(finalTranscript, finalTranscript + interimTranscript)
		}

		next.onerror = (event) => {
			if (recognition !== next) return
			const errorCode = event.error
			clearCurrent(next)
			handlers.onError(errorCode)
		}

		next.onend = () => {
			if (recognition !== next) return
			clearCurrent(next)
			handlers.onEnd()
		}

		recognition = next
		activeLanguage = language
		isActive = true

		try {
			next.start()
		} catch {
			clearCurrent(next)
			handlers.onStartFailed()
		}
	}

	return {
		start,
		stop,
		abort,
	}
}
