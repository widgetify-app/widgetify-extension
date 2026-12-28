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
		try {
			const isReady = await startAsk(channel, ['ready'], ANSWER_MS, 'are-you-there')
				.promise

			if (!isReady) {
				const loaded = startAsk(channel, ['ready'], LOAD_MS)
				const isCreated = await browser.windows
					.create({
						url: browser.runtime.getURL('/pomodoro-window.html'),
						type: 'popup',
						state: 'minimized',
						focused: false,
					})
					.then(() => true)
					.catch(() => false)

				if (!isCreated) {
					loaded.cancel()
					Analytics.event('pomodoro_window_failed')
					return
				}

				const hasLoaded = (await loaded.promise) === 'ready'
				if (!hasLoaded) {
					Analytics.event('pomodoro_window_failed')
					return
				}
			}

			const answer = startAsk(channel, ['opened', 'failed'], LOAD_MS)
			browser.runtime.sendMessage({ type: OPEN_MESSAGE }).catch(() => {})
			const isOpened = (await answer.promise) === 'opened'

			if (isOpened) Analytics.event('pomodoro_window_opened')
			else Analytics.event('pomodoro_window_failed')
		} finally {
			channel.close()
		}
	})
}

function startAsk(
	channel: BroadcastChannel,
	answers: WindowNews[],
	timeoutMs: number,
	question?: WindowNews
): { promise: Promise<WindowNews | null>; cancel: () => void } {
	let finish = (_news: WindowNews | null) => {}

	const promise = new Promise<WindowNews | null>((resolve) => {
		const done = (news: WindowNews | null) => {
			clearTimeout(timeout)
			channel.removeEventListener('message', onMessage)
			resolve(news)
		}
		finish = done
		const onMessage = ({ data }: MessageEvent<WindowNews>) => {
			if (answers.includes(data)) done(data)
		}
		const timeout = setTimeout(() => done(null), timeoutMs)
		channel.addEventListener('message', onMessage)
		if (question) channel.postMessage(question)
	})

	return {
		promise,
		cancel: () => finish(null),
	}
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
