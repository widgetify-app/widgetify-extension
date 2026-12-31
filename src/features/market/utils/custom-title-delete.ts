export const CUSTOM_TAB_TITLE_UNDO_MS = 5000

interface PendingDeleteEntry<TItem, TContext = undefined> {
	id: string
	item: TItem
	context: TContext
}

interface PendingDeleteCommitMeta {
	keepalive: boolean
	reason: 'timer' | 'flush'
}

type TimerHandle = ReturnType<typeof setTimeout>

interface PendingDeleteControllerOptions<TItem, TContext> {
	delayMs?: number
	setTimer?: (fn: () => void, ms: number) => TimerHandle
	clearTimer?: (handle: TimerHandle) => void
	getId: (item: TItem) => string
	onOptimisticRemove: (entry: PendingDeleteEntry<TItem, TContext>) => void
	onRestore: (entry: PendingDeleteEntry<TItem, TContext>) => void
	onCommit: (
		entry: PendingDeleteEntry<TItem, TContext>,
		meta: PendingDeleteCommitMeta
	) => Promise<void> | void
	onCommitSuccess?: (entry: PendingDeleteEntry<TItem, TContext>) => void
	onCommitError?: (entry: PendingDeleteEntry<TItem, TContext>, error: unknown) => void
	onUndo?: (entry: PendingDeleteEntry<TItem, TContext>) => void
	persistAdd?: (id: string) => void | Promise<void>
	persistRemove?: (id: string) => void | Promise<void>
	isAlreadyDeleted?: (error: unknown) => boolean
}

interface PendingRecord<TItem, TContext> {
	entry: PendingDeleteEntry<TItem, TContext>
	timer: TimerHandle
}

export function isNotFoundDeleteError(error: unknown): boolean {
	if (!error || typeof error !== 'object') return false
	const response = (error as { response?: { status?: unknown } }).response
	return response?.status === 404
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
	persistAdd,
	persistRemove,
	isAlreadyDeleted = isNotFoundDeleteError,
}: PendingDeleteControllerOptions<TItem, TContext>) {
	const pending = new Map<string, PendingRecord<TItem, TContext>>()
	const inFlight = new Set<string>()

	const finalize = async (id: string, meta: PendingDeleteCommitMeta) => {
		const record = pending.get(id)
		if (!record) return
		pending.delete(id)
		inFlight.add(id)
		try {
			await onCommit(record.entry, meta)
			inFlight.delete(id)
			void persistRemove?.(id)
			onCommitSuccess?.(record.entry)
		} catch (error) {
			inFlight.delete(id)
			if (isAlreadyDeleted(error)) {
				void persistRemove?.(id)
				onCommitSuccess?.(record.entry)
				return
			}
			if (meta.reason === 'flush') return
			void persistRemove?.(id)
			onRestore(record.entry)
			onCommitError?.(record.entry, error)
		}
	}

	const schedule = (item: TItem, context: TContext): boolean => {
		const id = getId(item)
		if (pending.has(id) || inFlight.has(id)) return false
		const entry: PendingDeleteEntry<TItem, TContext> = { id, item, context }
		onOptimisticRemove(entry)
		void persistAdd?.(id)
		const timer = setTimer(() => {
			void finalize(id, { keepalive: false, reason: 'timer' })
		}, delayMs)
		pending.set(id, { entry, timer })
		return true
	}

	const undo = (id: string): boolean => {
		const record = pending.get(id)
		if (!record) return false
		clearTimer(record.timer)
		pending.delete(id)
		void persistRemove?.(id)
		onRestore(record.entry)
		onUndo?.(record.entry)
		return true
	}

	const flushPending = (): string[] => {
		const ids = [...pending.keys()]
		for (const id of ids) {
			const record = pending.get(id)
			if (!record) continue
			clearTimer(record.timer)
			void finalize(id, { keepalive: true, reason: 'flush' })
		}
		return ids
	}

	const has = (id: string): boolean => pending.has(id)
	const isInFlight = (id: string): boolean => inFlight.has(id)
	const pendingIds = (): string[] => [...pending.keys()]

	return { schedule, undo, flushPending, has, isInFlight, pendingIds }
}

interface ReplayPendingDeletesOptions {
	loadIds: () => Promise<string[]>
	removeId: (id: string) => Promise<void> | void
	commit: (id: string) => Promise<void> | void
	shouldSkip?: (id: string) => boolean
	isAlreadyDeleted?: (error: unknown) => boolean
	onSuccess?: (id: string) => void
}

export async function replayPendingDeletes({
	loadIds,
	removeId,
	commit,
	shouldSkip,
	isAlreadyDeleted = isNotFoundDeleteError,
	onSuccess,
}: ReplayPendingDeletesOptions): Promise<{
	attempted: string[]
	completed: string[]
	failed: string[]
}> {
	const rawIds = await loadIds()
	const uniqueIds = [...new Set(rawIds.filter(Boolean))]
	const attempted: string[] = []
	const completed: string[] = []
	const failed: string[] = []

	for (const id of uniqueIds) {
		if (shouldSkip?.(id)) continue
		attempted.push(id)
		try {
			await commit(id)
			await removeId(id)
			onSuccess?.(id)
			completed.push(id)
		} catch (error) {
			if (isAlreadyDeleted(error)) {
				await removeId(id)
				onSuccess?.(id)
				completed.push(id)
			} else {
				failed.push(id)
			}
		}
	}

	return { attempted, completed, failed }
}
