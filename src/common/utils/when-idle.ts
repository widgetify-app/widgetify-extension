const LONGEST_WAIT_MS = 2000

export function whenIdle(): Promise<void> {
	return new Promise((resolve) => {
		requestIdleCallback(() => resolve(), { timeout: LONGEST_WAIT_MS })
	})
}
