export const CUSTOM_TAB_TITLE_UNDO_MS = 5000

interface PendingDeleteEntry<TItem, TContext = undefined> {
	id: string
	item: TItem
	context: TContext
}

type TimerHandle = ReturnType<typeof setTimeout>

interface PendingDeleteControllerOptions<TItem, TContext> {
	delayMs?: number
	setTimer?: (fn: () => void, ms: number) => TimerHandle
	clearTimer?: (handle: TimerHandle) => void
	getId: (item: TItem) => string
	onOptimisticRemove: (entry: PendingDeleteEntry<TItem, TContext>) => void
	onRestore: (entry: PendingDeleteEntry<TItem, TContext>) => void
	onCommit: (entry: PendingDeleteEntry<TItem, TContext>) => Promise<void> | void
	onCommitSuccess?: (entry: PendingDeleteEntry<TItem, TContext>) => void
	onCommitError?: (entry: PendingDeleteEntry<TItem, TContext>, error: unknown) => void
	onUndo?: (entry: PendingDeleteEntry<TItem, TContext>) => void
}

interface PendingRecord<TItem, TContext> {
	entry: PendingDeleteEntry<TItem, TContext>
	timer: TimerHandle
}

export function createPendingDeleteController<TItem, TContext = undefined>({
	delayMs = CUSTOM_TAB_TITLE_UNDO_MS,
	setTimer = (fn, ms) => setTimeout(fn, ms),
	clearTimer = (handle) => clearTimeout(handle),
	getId,
	onOptimisticRemove,
	onRestore,
	onCommit,
	onCommitSuccess,
	onCommitError,
	onUndo,
}: PendingDeleteControllerOptions<TItem, TContext>) {
	const pending = new Map<string, PendingRecord<TItem, TContext>>()

	const finalize = async (id: string) => {
		const record = pending.get(id)
		if (!record) return
		pending.delete(id)
		try {
			await onCommit(record.entry)
			onCommitSuccess?.(record.entry)
		} catch (error) {
			onRestore(record.entry)
			onCommitError?.(record.entry, error)
		}
	}

	const schedule = (item: TItem, context: TContext): boolean => {
		const id = getId(item)
		if (pending.has(id)) return false
		const entry: PendingDeleteEntry<TItem, TContext> = { id, item, context }
		onOptimisticRemove(entry)
		const timer = setTimer(() => {
			void finalize(id)
		}, delayMs)
		pending.set(id, { entry, timer })
		return true
	}

	const undo = (id: string): boolean => {
		const record = pending.get(id)
		if (!record) return false
		clearTimer(record.timer)
		pending.delete(id)
		onRestore(record.entry)
		onUndo?.(record.entry)
		return true
	}

	const has = (id: string): boolean => pending.has(id)
	const pendingIds = (): string[] => [...pending.keys()]

	return { schedule, undo, has, pendingIds }
}
