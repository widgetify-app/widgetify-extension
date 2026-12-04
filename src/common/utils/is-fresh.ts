export function isFresh(savedAt: unknown, now: number, maxAgeMs: number): boolean {
	return typeof savedAt === 'number' && savedAt <= now && now - savedAt < maxAgeMs
}
