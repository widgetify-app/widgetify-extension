import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { getFromStorage, setToStorage } from '@/common/storage'
import { installationId } from '@/common/utils/installation-id'
import { isFresh } from '@/common/utils/is-fresh'
import { openLink } from '@/common/utils/open-link'
import { whenIdle } from '@/common/utils/when-idle'
import { useAuth } from '@/context/auth.context'
import { useSignInPause } from '@/hooks/use-sign-in-pause'
import { shouldAskForPush, shouldRegisterPush } from './utils/push-ask'
import { pushBlocked, registerPushToken } from './utils/push'
import { refreshNotifications } from '@/services/extension/get-notifications.hook'
import {
	markNotificationRead,
	putPushSubscription,
} from '@/services/push/push-subscription'
import { PushAsk } from './components/push-ask'
import { usePushActions } from './hooks/use-push-actions'
import { usePushState } from './hooks/use-push-state'
import { coldTap } from './utils/cold-tap'

export { useAskForNotifications } from './hooks/use-ask-for-notifications'

const REGISTER_EVERY_MS = 3 * 24 * 60 * 60 * 1000
const ASK_AFTER_SIGN_IN_MS = 45_000

async function register(): Promise<void> {
	const saved = await getFromStorage('pushRegistration')

	if (isFresh(saved?.at, Date.now(), REGISTER_EVERY_MS)) return

	await whenIdle()

	const token = await registerPushToken()

	if (!token) return

	if (saved?.token !== token) {
		const sent = await putPushSubscription({
			installationId: await installationId(),
			token,
			platform: 'EXTENSION',
			appVersion: browser.runtime.getManifest().version,
		})
			.then(() => true)
			.catch(() => false)

		if (!sent) return
	}

	await setToStorage('pushRegistration', { token, at: Date.now() })
}

export function PushHost() {
	const queryClient = useQueryClient()
	const state = usePushState()
	const { turnOn } = usePushActions()
	const [askedAt, setAskedAt] = useState<number | null | undefined>(undefined)
	const [asking, setAsking] = useState(true)
	const { signedIn } = state
	const { signIns } = useAuth()
	const settled = useSignInPause(signIns, ASK_AFTER_SIGN_IN_MS)

	useEffect(() => {
		if (!settled) return
		getFromStorage('pushAskedAt').then((saved) => setAskedAt(saved ?? null))
	}, [settled])

	useEffect(() => {
		if (!signedIn) return

		const tap = coldTap(window.location.search)

		if (!tap) return

		window.history.replaceState(null, '', window.location.pathname)

		Analytics.event('push_tap')

		if (tap.notificationId) {
			markNotificationRead(tap.notificationId)
				.catch(() => {})
				.finally(() => refreshNotifications(queryClient))
		}

		openLink(tap.link)
	}, [signedIn, queryClient])

	const wantsRegistration = shouldRegisterPush({ ...state, askedAt: null })

	useEffect(() => {
		if (state.ready && wantsRegistration) register()
	}, [state.ready, wantsRegistration])

	const ask =
		state.ready &&
		settled &&
		askedAt !== undefined &&
		asking &&
		!pushBlocked() &&
		shouldAskForPush({ ...state, askedAt })

	if (!ask) return null

	return (
		<PushAsk
			onAccept={() => turnOn().finally(() => setAsking(false))}
			onLater={() => setAsking(false)}
		/>
	)
}
