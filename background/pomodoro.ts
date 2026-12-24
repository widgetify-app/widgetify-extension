import { t } from '../src/common/i18n'
import type { PomodoroTimer } from '../src/common/types/pomodoro.interface'
import { readPomodoroTimer, watchPomodoroTimer } from '../src/common/utils/pomodoro-store'
import { alarmTimeOf } from '../src/common/utils/pomodoro-timer'
import { settlePomodoroEnd } from '../src/services/pomodoro/settle-pomodoro-end'

const ALARM = 'pomodoro-end'

interface Worker {
	registration: { showNotification(title: string, options: object): Promise<void> }
	clients: {
		matchAll(options: {
			type: 'window'
			includeUncontrolled: boolean
		}): Promise<unknown[]>
	}
}

const worker = self as unknown as Worker

async function schedule(timer: PomodoroTimer | null) {
	if (!browser.alarms) return

	const when = alarmTimeOf(timer)
	if (when === null) await browser.alarms.clear(ALARM)
	else await browser.alarms.create(ALARM, { when })
}

async function finish() {
	const pages = await worker.clients.matchAll({
		type: 'window',
		includeUncontrolled: true,
	})
	const finished = await settlePomodoroEnd(pages.length > 0)
	if (!finished || finished.isMissed || Notification.permission !== 'granted') return

	await worker.registration.showNotification(t('widgets.tools.tab.pomodoroTitle'), {
		body:
			finished.ended.mode === 'work'
				? t('widgets.pomodoro.notify.workDone')
				: t('widgets.pomodoro.notify.breakDone'),
		icon: browser.runtime.getURL('/icons/icon128.png'),
		tag: ALARM,
		dir: 'rtl',
		lang: 'fa',
	})
}

function onAlarm(alarm: { name: string }) {
	if (alarm.name === ALARM) return finish()
}

function listenToAlarm() {
	if (browser.alarms && !browser.alarms.onAlarm.hasListener(onAlarm)) {
		browser.alarms.onAlarm.addListener(onAlarm)
	}
}

export function setupPomodoro() {
	if (import.meta.env.FIREFOX) return

	watchPomodoroTimer(schedule)
	listenToAlarm()

	browser.permissions.onAdded.addListener(async () => {
		listenToAlarm()
		await schedule(await readPomodoroTimer())
	})

	browser.runtime.onStartup.addListener(async () => {
		await schedule(await readPomodoroTimer())
	})
}
