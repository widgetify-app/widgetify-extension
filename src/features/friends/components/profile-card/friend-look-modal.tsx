import { Suspense, useEffect, useState } from 'react'
import { t } from '@/common/i18n'
import { lazyView, preloadWhenIdle } from '@/common/utils/lazy-view'
import { callEvent, listenEvent } from '@/common/utils/call-event'
import { Modal, Spinner } from '@/components/ui'
import type { FriendLookTarget } from './profile-card'

const FriendLookContent = lazyView(() =>
	import('./friend-look-content').then((module) => module.FriendLookContent)
)

export function FriendLookModalListener() {
	const [target, setTarget] = useState<FriendLookTarget | null>(null)
	const [isSteppedAside, setIsSteppedAside] = useState(false)

	useEffect(() => listenEvent('openFriendLook', setTarget), [])

	useEffect(() => preloadWhenIdle([FriendLookContent]), [])

	const close = () => {
		setTarget(null)
		setIsSteppedAside(false)
	}

	const stepAside = (aside: boolean) => {
		setIsSteppedAside(aside)
		if (aside) callEvent('close_friends_bottomSheet')
	}

	return (
		<Modal
			isOpen={Boolean(target)}
			onClose={close}
			size="md"
			stepAside={isSteppedAside}
			title={target ? t('friends.card.lookTitle', { name: target.name }) : ''}
		>
			{target && (
				<Suspense
					fallback={
						<div className="flex justify-center py-16">
							<Spinner size="lg" />
						</div>
					}
				>
					<FriendLookContent
						target={target}
						onStepAside={stepAside}
						onClose={close}
					/>
				</Suspense>
			)}
		</Modal>
	)
}
