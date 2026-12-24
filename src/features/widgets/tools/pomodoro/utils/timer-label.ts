import type { MessageKey } from '@/common/i18n'
import type { PomodoroTimer } from '@/common/types/pomodoro.interface'
import { isUncounted } from '@/common/utils/pomodoro-timer'

export function timerLabelKey(
	timer: PomodoroTimer | null,
	isSignedIn: boolean
): MessageKey {
	const isBreak = timer?.mode === 'short-break'

	if (!timer || timer.status === 'idle') {
		return isBreak
			? 'widgets.pomodoro.mode.shortBreak'
			: 'widgets.pomodoro.settings.workLabel'
	}
	if (timer.status === 'paused') return 'widgets.pomodoro.timer.paused'
	if (isUncounted(timer, isSignedIn)) return 'widgets.pomodoro.timer.notCounted'

	return isBreak
		? 'widgets.pomodoro.timer.untilWork'
		: 'widgets.pomodoro.timer.untilBreak'
}

export function timerHintKey(
	timer: PomodoroTimer | null,
	isSignedIn: boolean
): MessageKey | null {
	if (timer?.status !== 'running' || timer.mode !== 'work' || !isSignedIn) return null
	if (!timer.isSynced) return 'widgets.pomodoro.timer.offlineHint'

	return timer.isDayFull
		? 'widgets.pomodoro.timer.dayFullHint'
		: 'widgets.pomodoro.timer.closeHint'
}
