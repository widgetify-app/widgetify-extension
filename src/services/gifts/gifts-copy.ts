export interface GiftsCopyEntry {
	value: unknown
	at: number
}

interface GiftsCopyIo {
	get: () => Promise<GiftsCopyEntry | null | undefined>
	set: (entry: GiftsCopyEntry) => Promise<void>
	remove: () => Promise<void>
	markSeen: (raw: unknown, programId: string) => unknown
}

export function createGiftsCopyStore(io: GiftsCopyIo) {
	let epoch = 0
	let queue: Promise<unknown> = Promise.resolve()

	const run = <T>(task: () => Promise<T>): Promise<T> => {
		const next = queue.then(task, task)
		queue = next.catch(() => undefined)
		return next
	}

	return {
		read: () => run(() => io.get()),
		write: (entry: GiftsCopyEntry) => {
			epoch += 1
			return run(() => io.set(entry))
		},
		clear: () => {
			epoch += 1
			return run(() => io.remove())
		},
		markSeen: (programId: string) => {
			const startEpoch = epoch
			return run(async () => {
				if (epoch !== startEpoch) return

				const saved = await io.get()
				if (epoch !== startEpoch || !saved) return

				await io.set({
					value: io.markSeen(saved.value, programId),
					at: saved.at,
				})
			})
		},
	}
}
