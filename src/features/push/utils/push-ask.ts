interface PushState {
	available: boolean
	signedIn: boolean
	enabledHere: boolean
	preferenceOn: boolean
	askedAt: number | null
}

export function shouldAskForPush(state: PushState): boolean {
	if (!state.available || !state.signedIn) return false
	if (state.enabledHere || !state.preferenceOn) return false

	return state.askedAt === null
}

export function shouldRegisterPush(state: PushState): boolean {
	return state.available && state.signedIn && state.enabledHere && state.preferenceOn
}
