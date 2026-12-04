export function inboxPhase(
	hasData: boolean,
	isError: boolean
): 'loading' | 'failed' | 'ready' {
	if (hasData) return 'ready'

	return isError ? 'failed' : 'loading'
}
