import { useEffect, useRef, useState } from 'react'
import { getFromStorage, watchStorage } from '@/common/storage'
import type { PomodoroSettings, PomodoroTimer } from '@/common/types/pomodoro.interface'
import { readPomodoroTimer, watchPomodoroTimer } from '@/common/utils/pomodoro-store'
import { isTimerDue, secondsLeft } from '@/common/utils/pomodoro-timer'
import { ALARM_SOUND_URL } from '../constants'
import { finishPomodoro, syncPomodoro } from '../utils/pomodoro-actions'
import { shouldPlayAlarm } from '../utils/pomodoro-alarm'

const TICK_MS = 250
const SOUND_LOCK = 'pomodoro-sound'
const SOUND_HOLD_MS = 5000

export function usePomodoroTimer(clock: Window = window) {
	const [timer, setTimer] = useState<PomodoroTimer | null>(null)
	const [settings, setSettings] = useState<PomodoroSettings | null>(null)
	const [isSettingsLoaded, setIsSettingsLoaded] = useState(false)
	const [isSignedIn, setIsSignedIn] = useState(false)
	const [now, setNow] = useState(() => Date.now())
	const lastPlayedAtRef = useRef(0)

	useEffect(() => {
		let isMounted = true
		readPomodoroTimer().then(setTimer)
		getFromStorage('pomodoro_settings')
			.then((value) => {
				if (!isMounted) return
				setSettings(value)
				setIsSettingsLoaded(true)
			})
			.catch(() => {
				if (isMounted) setIsSettingsLoaded(true)
			})
		getFromStorage('auth_token').then((token) => setIsSignedIn(Boolean(token)))
		syncPomodoro()

		const onVisible = () => {
			if (document.visibilityState === 'visible') syncPomodoro()
		}
		document.addEventListener('visibilitychange', onVisible)

		const stops = [
			watchPomodoroTimer((value) => {
				setNow(Date.now())
				setTimer(value)
			}),
			watchStorage('pomodoro_settings', (value) => {
				setSettings(value)
				setIsSettingsLoaded(true)
			}),
			watchStorage('auth_token', (token) => {
				setIsSignedIn(Boolean(token))
				if (token) syncPomodoro({ isForced: true })
			}),
		]

		return () => {
			isMounted = false
			document.removeEventListener('visibilitychange', onVisible)
			for (const stop of stops) stop()
		}
	}, [])

	const isRunning = timer?.status === 'running'

	useEffect(() => {
		if (!isRunning) return
		const tick = () => {
			const time = Date.now()
			setNow(time)
			if (isTimerDue(timer, time)) finishPomodoro()
		}
		tick()
		const interval = clock.setInterval(tick, TICK_MS)
		return () => clock.clearInterval(interval)
	}, [isRunning, timer, clock])

	const finishedWorkAt = timer?.finished?.mode === 'work' ? timer.finished.at : 0
	const isAlarmOn = settings?.alarmEnabled ?? true

	useEffect(() => {
		const shouldPlay = shouldPlayAlarm({
			finishedWorkAt,
			isSettingsLoaded,
			isAlarmOn,
			now: Date.now(),
			holdMs: SOUND_HOLD_MS,
			lastPlayedAt: lastPlayedAtRef.current,
		})
		if (!shouldPlay) return
		lastPlayedAtRef.current = finishedWorkAt
		playAlarmOnce()
	}, [finishedWorkAt, isSettingsLoaded, isAlarmOn])

	return {
		timer,
		settings,
		isSignedIn,
		seconds: secondsLeft(timer, settings, now),
	}
}

function playAlarmOnce() {
	if (import.meta.env.FIREFOX) return

	navigator.locks.request(SOUND_LOCK, { ifAvailable: true }, async (lock) => {
		if (!lock) return
		new Audio(ALARM_SOUND_URL).play().catch(() => {})
		await new Promise((resolve) => setTimeout(resolve, SOUND_HOLD_MS))
	})
}
