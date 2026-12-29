import { useEffect, useRef, useState } from 'react'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { showToast } from '@/common/toast'
import {
	createVoiceRecognitionSession,
	type SpeechRecognitionLike,
} from '../utils/voice-recognition-session'

declare global {
	interface Window {
		SpeechRecognition: any
		webkitSpeechRecognition: any
	}
}

export type VoiceSearchError = 'permission-denied' | 'unsupported' | 'failed' | null

interface UseVoiceSearchReturn {
	isListening: boolean
	currentTranscript: string
	error: VoiceSearchError
	startVoiceSearch: () => void
	stopVoiceSearch: () => void
}

const PERMISSION_ERRORS = ['not-allowed', 'service-not-allowed', 'audio-capture']

export function useVoiceSearch(
	onResult: (transcript: string) => void,
	language: string = 'fa-IR'
): UseVoiceSearchReturn {
	const [isListening, setIsListening] = useState(false)
	const [currentTranscript, setCurrentTranscript] = useState('')
	const [error, setError] = useState<VoiceSearchError>(null)
	const onResultRef = useRef(onResult)
	onResultRef.current = onResult
	const languageRef = useRef(language)
	languageRef.current = language
	const sessionRef = useRef<ReturnType<typeof createVoiceRecognitionSession> | null>(
		null
	)

	const getSession = () => {
		if (!sessionRef.current) {
			sessionRef.current = createVoiceRecognitionSession({
				createRecognition: () => {
					const SpeechRecognition =
						window.SpeechRecognition || window.webkitSpeechRecognition
					if (!SpeechRecognition) {
						setError('unsupported')
						showToast(t('widgets.search.voice.unsupported'), 'error')
						return null
					}

					return new SpeechRecognition() as SpeechRecognitionLike
				},
				handlers: {
					onStart: () => {
						setIsListening(true)
						setCurrentTranscript('')
						setError(null)
						Analytics.event('voice_search_started')
					},
					onResult: (finalTranscript, fullTranscript) => {
						setCurrentTranscript(fullTranscript)

						if (finalTranscript) {
							onResultRef.current(finalTranscript)
							Analytics.event('voice_search_transcribed')
						}
					},
					onError: (errorCode) => {
						setIsListening(false)
						Analytics.event('voice_search_error', { error: errorCode })

						if (errorCode === 'aborted' || errorCode === 'no-speech') return

						setError(
							PERMISSION_ERRORS.includes(errorCode)
								? 'permission-denied'
								: 'failed'
						)
					},
					onEnd: () => {
						setIsListening(false)
					},
					onStartFailed: () => {
						setIsListening(false)
						setError('failed')
					},
				},
			})
		}

		return sessionRef.current
	}

	useEffect(() => {
		return () => {
			sessionRef.current?.abort()
		}
	}, [language])

	const startVoiceSearch = () => {
		getSession().start(languageRef.current)
	}

	const stopVoiceSearch = () => {
		sessionRef.current?.stop()
	}

	return {
		isListening,
		currentTranscript,
		error,
		startVoiceSearch,
		stopVoiceSearch,
	}
}
