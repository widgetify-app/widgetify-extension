export function getBlurModeToggleAction(
	isEnabled: boolean,
	hasConfirmed: unknown
): 'confirm' | 'enable' | 'disable' {
	if (isEnabled) return 'disable'
	return hasConfirmed === true ? 'enable' : 'confirm'
}
