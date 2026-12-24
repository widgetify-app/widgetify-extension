export function formatTimer(seconds: number): string {
	const mins = Math.floor(seconds / 60)
	const secs = seconds % 60
	return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

export function stepDuration(
	value: number,
	step: number,
	min: number,
	max: number
): number {
	const size = Math.abs(step)
	const next =
		step > 0
			? (Math.floor(value / size) + 1) * size
			: (Math.ceil(value / size) - 1) * size
	return Math.min(max, Math.max(min, next))
}
