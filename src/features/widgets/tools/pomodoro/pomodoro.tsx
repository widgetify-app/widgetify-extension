import { t } from '@/common/i18n'
import type React from 'react'
import { type ReactNode, useState } from 'react'
import Analytics from '@/analytics'
import { setToStorage } from '@/common/storage'
import { showToast } from '@/common/toast'
import type { PomodoroSettings, TimerMode } from '@/common/types/pomodoro.interface'
import { minutesOf } from '@/common/utils/pomodoro-timer'
import { PopoverMenuItem, TabNavigation, Tooltip } from '@/components/ui'
import { WidgetEmpty } from '@/features/widgets/components/widget-empty'
import {
	WidgetBackButton,
	WidgetHeaderButton,
} from '@/features/widgets/components/widget-header'
import { useWidgetMenuActions } from '@/features/widgets/widget-menu.context'
import { Icon, type IconName } from '@/icons'
import { TopUsersType } from '@/services/pomodoro/get-top-users.hook'
import { ToolHeader } from '../components/tool-header'
import { usePomodoroTimer } from '../hooks/use-pomodoro-timer'
import { ControlButton } from './components/control-button'
import { RequestNotificationModal } from './components/request-notification-modal'
import { PomodoroSettingsForm } from './components/settings-form'
import { PomodoroSettingsPanel } from './components/settings-panel'
import { TimerDisplay } from './components/timer-display'
import { DEFAULT_SETTINGS } from './constants'
import { TopUsersTab } from './top-users/top-users'
import { pausePomodoro, playPomodoro, resetPomodoro } from '../utils/pomodoro-actions'
import { askToRingInBackground } from './utils/ask-to-ring'
import { canOpenPomodoroWindow, openPomodoroWindow } from './utils/pomodoro-window'
import { timerHintKey, timerLabelKey } from './utils/timer-label'

interface PomodoroTimerProps {
	tabs?: ReactNode
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({ tabs }) => {
	const { timer, settings: storedSettings, isSignedIn, seconds } = usePomodoroTimer()
	const settings = storedSettings ?? DEFAULT_SETTINGS
	const [isBusy, setIsBusy] = useState(false)
	const [showSettings, setShowSettings] = useState(false)
	const [currentTab, setCurrentTab] = useState<'timer' | 'top-users'>('timer')
	const [showRequireNotificationModal, setShowRequireNotificationModal] =
		useState(false)
	const [topUsersType, setTopUsersType] = useState<TopUsersType>(TopUsersType.ALL_TIME)

	const mode = timer?.mode ?? 'work'
	const isRunning = timer?.status === 'running'
	const isActive = timer !== null && timer.status !== 'idle'
	const total = (isActive ? timer.minutes : minutesOf(mode, settings)) * 60
	const hasWindow = canOpenPomodoroWindow() && !timer?.isBanned

	const run = async (action: () => Promise<boolean>) => {
		setIsBusy(true)
		const isDone = await action()
		setIsBusy(false)
		if (!isDone) showToast(t('widgets.pomodoro.timer.actionError'), 'error')
	}

	const handleStart = () => {
		if (!settings.isWindowOff) openPomodoroWindow()
		askToRingInBackground()
		if (Notification.permission === 'default') setShowRequireNotificationModal(true)

		Analytics.event('pomodoro_start_timer', { mode, remaining_time: seconds })

		run(playPomodoro)
	}

	const handlePause = () => {
		Analytics.event('pomodoro_pause_timer', { mode, remaining_time: seconds })
		run(pausePomodoro)
	}

	const handleReset = () => {
		Analytics.event('pomodoro_reset_timer', { action: 'reset', mode })
		run(() => resetPomodoro(mode))
	}

	const handleModeChange = (newMode: TimerMode) => {
		if (newMode === mode) return
		Analytics.event('pomodoro_mode_change', {
			previous_mode: mode,
			new_mode: newMode,
		})
		run(() => resetPomodoro(newMode))
	}

	const handleUpdateSettings = (newSettings: PomodoroSettings) => {
		setToStorage('pomodoro_settings', newSettings)
	}

	const onChangeTopUsersType = (val: TopUsersType) => {
		setTopUsersType(val)
		Analytics.event(`${val}_top_users_view`)
	}

	const settingsSummary = t('widgets.pomodoro.timer.sessionSummary', {
		p0: settings.workTime,
		p1: settings.shortBreakTime,
	})
	const openSettings = () => setShowSettings(true)

	useWidgetMenuActions(
		<>
			{hasWindow && (
				<PopoverMenuItem
					icon={<Icon name="pictureInPicture" size={14} />}
					label={t('widgets.pomodoro.window.title')}
					onClick={openPomodoroWindow}
				/>
			)}
			<PopoverMenuItem
				icon={<Icon name="timer" size={14} />}
				label={t('widgets.pomodoro.settings.panelTitle')}
				description={settingsSummary}
				onClick={openSettings}
			/>
		</>
	)

	const isBreak = mode === 'short-break'
	const isInModal = !tabs
	const labelKey = timerLabelKey(timer, isSignedIn)
	const hintKey = timerHintKey(timer, isSignedIn)

	const timerView = timer?.isBanned ? (
		<div className="flex-1 min-h-0">
			<WidgetEmpty
				art="lock"
				title={t('widgets.pomodoro.banned.title')}
				description={t('widgets.pomodoro.banned.hint')}
			/>
		</div>
	) : (
		<div className="flex flex-col items-center justify-center flex-1 min-w-0 min-h-0 gap-2.5">
			<div className="relative flex justify-center w-full">
				<TabNavigation
					tabMode="simple"
					activeTab={mode}
					onTabClick={(value) => handleModeChange(value)}
					tabs={[
						{ label: t('widgets.pomodoro.timer.work'), id: 'work' as const },
						{
							label: t('widgets.pomodoro.settings.break'),
							id: 'short-break' as const,
						},
					]}
					size="sm"
					className="h-7 p-0.5 border-none rounded-xl w-37.5 bg-fill"
					activeBgClass="bg-raised rounded-lg shadow-sm"
					activeTextClass="text-fg-strong"
				/>
				{hasWindow && !isInModal && (
					<span className="absolute inset-y-0 end-0 hidden widget-control [@container_widget_(min-width:210px)]:block">
						<WidgetHeaderButton
							label={t('widgets.pomodoro.window.title')}
							icon="pictureInPicture"
							onClick={openPomodoroWindow}
						/>
					</span>
				)}
			</div>

			<TimerDisplay
				timeLeft={seconds}
				progress={total > 0 ? (seconds / total) * 100 : 0}
				mode={mode}
				label={t(labelKey)}
				isLarge={isInModal}
			/>

			<div className="flex items-center gap-4.5">
				<ControlButton
					icon="reload"
					label={t('widgets.pomodoro.timer.reset')}
					onClick={handleReset}
					isDisabled={isBusy}
				/>
				{isRunning ? (
					<Tooltip key={hintKey} content={hintKey && t(hintKey)} delay={500}>
						<ControlButton
							icon="pause"
							label={t('widgets.pomodoro.timer.pause')}
							onClick={handlePause}
							isDisabled={isBusy}
							isPrimary
						/>
					</Tooltip>
				) : (
					<ControlButton
						icon="play"
						label={t('widgets.pomodoro.timer.start')}
						onClick={handleStart}
						isDisabled={isBusy}
						isPrimary
					/>
				)}
				{isBreak ? (
					<ControlButton
						icon="check"
						label={t('widgets.pomodoro.timer.goToWork')}
						onClick={() => handleModeChange('work')}
						isDisabled={isBusy}
					/>
				) : (
					<ControlButton
						icon="coffee"
						label={t('widgets.pomodoro.timer.goToBreak')}
						onClick={() => handleModeChange('short-break')}
						isDisabled={isBusy}
					/>
				)}
			</div>
		</div>
	)

	return (
		<>
			{currentTab === 'top-users' ? (
				<>
					<ToolHeader
						tabs={tabs}
						title={t('widgets.pomodoro.leaderboard.open')}
						leading={
							<WidgetBackButton
								label={t('widgets.pomodoro.leaderboard.back')}
								onClick={() => setCurrentTab('timer')}
							/>
						}
					/>
					<TabNavigation
						tabMode="simple"
						activeTab={topUsersType}
						onTabClick={onChangeTopUsersType}
						tabs={[
							{
								label: t('widgets.pomodoro.leaderboard.today'),
								id: TopUsersType.DAILY,
							},
							{
								label: t('widgets.pomodoro.leaderboard.thisWeek'),
								id: TopUsersType.WEEKLY,
							},
							{
								label: t('widgets.pomodoro.leaderboard.all'),
								id: TopUsersType.ALL_TIME,
							},
						]}
						size="sm"
						className="h-7 p-0.5 border-none rounded-xl shrink-0 bg-fill"
						activeBgClass="bg-raised rounded-lg shadow-sm"
						activeTextClass="text-fg-strong"
					/>
					<TopUsersTab type={topUsersType} />
				</>
			) : isInModal ? (
				<div className="flex flex-1 min-h-0 gap-5">
					{timerView}
					<aside
						aria-label={t('widgets.pomodoro.settings.panelTitle')}
						className="flex flex-col w-60 gap-2.5 shrink-0 border-s border-line ps-5"
					>
						<h4 className="text-xs font-bold text-fg-strong">
							{t('widgets.pomodoro.settings.open')}
						</h4>
						<PomodoroSettingsForm
							settings={settings}
							onChange={handleUpdateSettings}
						/>
						<div className="flex flex-col gap-1.5 mt-auto">
							{hasWindow && (
								<PanelLink
									icon="pictureInPicture"
									label={t('widgets.pomodoro.window.title')}
									onClick={openPomodoroWindow}
								/>
							)}
							<PanelLink
								icon="crown"
								iconClassName="text-warning"
								label={t('widgets.pomodoro.leaderboard.open')}
								onClick={() => setCurrentTab('top-users')}
							/>
						</div>
					</aside>
				</div>
			) : (
				<>
					<ToolHeader
						tabs={tabs}
						actions={
							<WidgetHeaderButton
								label={t('widgets.pomodoro.leaderboard.open')}
								icon="crown"
								onClick={() => setCurrentTab('top-users')}
							/>
						}
					/>
					{timerView}
				</>
			)}
			<PomodoroSettingsPanel
				isOpen={showSettings}
				onClose={() => setShowSettings(false)}
				settings={settings}
				onUpdateSettings={handleUpdateSettings}
			/>
			<RequestNotificationModal
				setShowRequireNotificationModal={setShowRequireNotificationModal}
				showRequireNotificationModal={showRequireNotificationModal}
			/>
		</>
	)
}

interface PanelLinkProps {
	icon: IconName
	iconClassName?: string
	label: string
	onClick: () => void
}

function PanelLink({ icon, iconClassName, label, onClick }: PanelLinkProps) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex items-center h-10 gap-2 px-3 text-xs font-semibold cursor-pointer rounded-xl bg-fill text-fg transition-ui hover:bg-fill-2 focus-visible:focus-ring"
		>
			<Icon name={icon} size={14} aria-hidden="true" className={iconClassName} />
			{label}
			<Icon
				name="chevronLeft"
				size={14}
				aria-hidden="true"
				className="ms-auto text-fg-faint"
			/>
		</button>
	)
}
