import { useEffect, useState } from 'react'
import { useModalOpen } from '@/hooks/use-modal-open'

interface SignInPauseState {
	signIns: number
	waitedFor: number
	modalOpen: boolean
}

export function signInPause(state: SignInPauseState): 'over' | 'held' | 'counting' {
	if (state.signIns === state.waitedFor || state.signIns === 0) return 'over'

	return state.modalOpen ? 'held' : 'counting'
}

export function useSignInPause(signIns: number, delayMs: number): boolean {
	const modalOpen = useModalOpen()
	const [waitedFor, setWaitedFor] = useState(0)
	const phase = signInPause({ signIns, waitedFor, modalOpen })

	useEffect(() => {
		if (phase !== 'counting') return

		const timer = setTimeout(() => setWaitedFor(signIns), delayMs)

		return () => clearTimeout(timer)
	}, [phase, signIns, delayMs])

	return phase === 'over'
}
