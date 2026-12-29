type RefreshOutcome =
	| { status: 'refreshed'; token: string }
	| { status: 'unauthorized' }
	| { status: 'transient'; error: unknown }

function isUnauthorizedRefreshError(error: unknown): boolean {
	if (!error || typeof error !== 'object') return false
	const response = (error as { response?: { status?: unknown } }).response
	return response?.status === 401 || response?.status === 403
}

interface RefreshCoordinatorDeps {
	getRefreshToken: () => Promise<string | null>
	requestRefresh: (refreshToken: string) => Promise<unknown>
	saveAccessToken: (token: string) => Promise<void>
	onUnauthorized: () => void
}

export function createRefreshCoordinator(deps: RefreshCoordinatorDeps) {
	let inFlight: Promise<RefreshOutcome> | null = null

	const run = async (): Promise<RefreshOutcome> => {
		try {
			const refreshToken = await deps.getRefreshToken()
			if (!refreshToken) {
				deps.onUnauthorized()
				return { status: 'unauthorized' }
			}

			const payload = await deps.requestRefresh(refreshToken)
			const newToken =
				payload && typeof payload === 'object'
					? (payload as { data?: unknown }).data
					: null

			if (typeof newToken !== 'string' || newToken.length === 0) {
				deps.onUnauthorized()
				return { status: 'unauthorized' }
			}

			await deps.saveAccessToken(newToken)
			return { status: 'refreshed', token: newToken }
		} catch (error) {
			if (isUnauthorizedRefreshError(error)) {
				deps.onUnauthorized()
				return { status: 'unauthorized' }
			}
			return { status: 'transient', error }
		} finally {
			inFlight = null
		}
	}

	return {
		refresh(): Promise<RefreshOutcome> {
			if (!inFlight) {
				inFlight = run()
			}
			return inFlight
		},
	}
}
