import { useEffect, useState } from 'react'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { isUncounted, minutesOf } from '@/common/utils/pomodoro-timer'
import { usePomodoroTimer } from '../../../hooks/use-pomodoro-timer'
import { formatTimer } from '../../../utils/pomodoro-time'
import { ControlButton } from '../../components/control-button'
import {
	pausePomodoro,
	playPomodoro,
	resetPomodoro,
} from '../../../utils/pomodoro-actions'
import { timerLabelKey } from '../../utils/timer-label'

interface MiniTimerProps {
	floating: Window
}

export function MiniTimer({ floating }: MiniTimerProps) {
	const { timer, settings, isSignedIn, seconds } = usePomodoroTimer(floating)
	const [isBusy, setIsBusy] = useState(false)
	const mode = timer?.mode ?? 'work'
	const isActive = timer !== null && timer.status !== 'idle'
	const total = (isActive ? timer.minutes : minutesOf(mode, settings)) * 60
	const time = formatTimer(seconds)
	const labelKey = timerLabelKey(timer, isSignedIn)

	useEffect(() => {
		floating.document.title = t('widgets.tools.tab.pomodoroTitle')
	}, [floating])

	useEffect(() => {
		if (timer?.isBanned) floating.close()
	}, [timer?.isBanned, floating])

	const run = async (action: () => Promise<unknown>) => {
		setIsBusy(true)
		await action()
		setIsBusy(false)
	}

	const main =
		timer?.status === 'running'
			? ({ icon: 'pause', label: 'widgets.pomodoro.timer.pause' } as const)
			: ({ icon: 'play', label: 'widgets.pomodoro.timer.start' } as const)

	const onMain = () => run(timer?.status === 'running' ? pausePomodoro : playPomodoro)

	return (
		<main className="flex items-center w-screen h-screen gap-3 px-4 bg-surface text-fg">
			<div role="timer" className="flex flex-col flex-1 min-w-0 gap-1.5">
				<span className="text-3xl font-extrabold leading-none tabular-nums text-fg-strong">
					{time}
				</span>
				<span
					className={cn(
						'truncate text-2xs',
						isUncounted(timer, isSignedIn)
							? 'font-semibold text-fg'
							: 'text-fg-muted'
					)}
				>
					{t(labelKey)}
				</span>
				<span className="h-1 overflow-hidden rounded-full bg-fill-2">
					<span
						className={cn(
							'block h-full rounded-full',
							mode === 'work' ? 'bg-brand' : 'bg-success'
						)}
						style={{ width: `${total > 0 ? (seconds / total) * 100 : 0}%` }}
					/>
				</span>
			</div>
			<ControlButton
				icon="reload"
				label={t('widgets.pomodoro.timer.reset')}
				onClick={() => run(() => resetPomodoro(mode))}
				isDisabled={isBusy}
			/>
			<ControlButton
				icon={main.icon}
				label={t(main.label)}
				onClick={onMain}
				isDisabled={isBusy}
				isPrimary
			/>
		</main>
	)
}
