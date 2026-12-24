import Analytics from '@/analytics'

type WindowNews = 'are-you-there' | 'ready' | 'opened' | 'failed'

const CHANNEL = 'pomodoro-window'
const OPEN_LOCK = 'pomodoro-window-open'
const OPEN_MESSAGE = 'OPEN_POMODORO_WINDOW'
const ANSWER_MS = 150
const LOAD_MS = 4000

export function canOpenPomodoroWindow(): boolean {
	return !import.meta.env.FIREFOX && 'documentPictureInPicture' in window
}

export async function openPomodoroWindow() {
	if (!canOpenPomodoroWindow()) return

	await navigator.locks.request(OPEN_LOCK, { ifAvailable: true }, async (lock) => {
		if (!lock) return

		const channel = new BroadcastChannel(CHANNEL)
		const isReady = await askFor(channel, ['ready'], ANSWER_MS, 'are-you-there')

		if (!isReady) {
			const loaded = askFor(channel, ['ready'], LOAD_MS)
			await browser.windows
				.create({
					url: browser.runtime.getURL('/pomodoro-window.html'),
					type: 'popup',
					state: 'minimized',
					focused: false,
				})
				.catch(() => {})
			await loaded
		}

		const answer = askFor(channel, ['opened', 'failed'], LOAD_MS)
		browser.runtime.sendMessage({ type: OPEN_MESSAGE }).catch(() => {})
		const isOpened = (await answer) === 'opened'
		channel.close()

		if (isOpened) Analytics.event('pomodoro_window_opened')
		else Analytics.event('pomodoro_window_failed')
	})
}

function askFor(
	channel: BroadcastChannel,
	answers: WindowNews[],
	timeoutMs: number,
	question?: WindowNews
): Promise<WindowNews | null> {
	return new Promise((resolve) => {
		const finish = (news: WindowNews | null) => {
			clearTimeout(timeout)
			channel.removeEventListener('message', onMessage)
			resolve(news)
		}
		const onMessage = ({ data }: MessageEvent<WindowNews>) => {
			if (answers.includes(data)) finish(data)
		}
		const timeout = setTimeout(() => finish(null), timeoutMs)
		channel.addEventListener('message', onMessage)
		if (question) channel.postMessage(question)
	})
}

export function hostPomodoroWindow(open: () => Promise<boolean>): () => void {
	const channel = new BroadcastChannel(CHANNEL)
	const tell = (news: WindowNews) => channel.postMessage(news)

	const onMessage = ({ data }: MessageEvent<WindowNews>) => {
		if (data === 'are-you-there') tell('ready')
	}
	const onOpen = (message: { type?: string }) => {
		if (message?.type !== OPEN_MESSAGE) return
		open().then((isOpened) => tell(isOpened ? 'opened' : 'failed'))
	}

	channel.addEventListener('message', onMessage)
	browser.runtime.onMessage.addListener(onOpen)
	tell('ready')

	return () => {
		browser.runtime.onMessage.removeListener(onOpen)
		channel.close()
	}
}
