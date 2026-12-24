export function askToRingInBackground() {
	if (import.meta.env.FIREFOX) return
	browser.permissions.request({ permissions: ['alarms'] }).catch(() => {})
}
