import type { FetchedNote, NoteCreateInput } from '@/services/note/note.interface'

type NotePatch = Pick<NoteCreateInput, 'title' | 'body' | 'priority'>

interface PendingNoteSave {
	id: string
	revision: number
	payload: NoteCreateInput
}

function extractPatch(updates: Partial<FetchedNote>): NotePatch {
	const patch: NotePatch = {}
	if (updates.title !== undefined) patch.title = updates.title
	if (updates.body !== undefined) patch.body = updates.body
	if (updates.priority !== undefined) patch.priority = updates.priority
	return patch
}

export function createNoteSaveQueue() {
	const pendingPatches = new Map<string, NotePatch>()
	const revisions = new Map<string, number>()
	const inFlightCounts = new Map<string, number>()
	const deletedIds = new Set<string>()

	const queue = (id: string, updates: Partial<FetchedNote>): boolean => {
		if (deletedIds.has(id)) return false
		const patch = extractPatch(updates)
		if (Object.keys(patch).length === 0) return false

		const existing = pendingPatches.get(id) ?? {}
		pendingPatches.set(id, { ...existing, ...patch })
		revisions.set(id, (revisions.get(id) ?? 0) + 1)
		return true
	}

	const beginSave = (id: string): PendingNoteSave | null => {
		if (deletedIds.has(id)) {
			pendingPatches.delete(id)
			return null
		}

		const patch = pendingPatches.get(id)
		if (!patch) return null

		pendingPatches.delete(id)
		inFlightCounts.set(id, (inFlightCounts.get(id) ?? 0) + 1)

		return {
			id,
			revision: revisions.get(id) ?? 0,
			payload: { id, ...patch },
		}
	}

	const finishSave = (id: string, revision: number): boolean => {
		const remaining = Math.max(0, (inFlightCounts.get(id) ?? 1) - 1)
		if (remaining === 0) inFlightCounts.delete(id)
		else inFlightCounts.set(id, remaining)

		if (deletedIds.has(id)) return false
		if (pendingPatches.has(id)) return false
		return (revisions.get(id) ?? 0) === revision
	}

	const markDeleting = (id: string) => {
		deletedIds.add(id)
		pendingPatches.delete(id)
		revisions.set(id, (revisions.get(id) ?? 0) + 1)
	}

	const restoreAfterDeleteError = (id: string) => {
		deletedIds.delete(id)
	}

	const isDirty = (id: string): boolean => {
		return pendingPatches.has(id) || inFlightCounts.has(id)
	}

	const mergeWithLocal = (
		incoming: FetchedNote[],
		local: FetchedNote[]
	): FetchedNote[] => {
		const localById = new Map(local.map((note) => [note.id, note]))
		return incoming
			.filter((note) => !deletedIds.has(note.id))
			.map((note) => {
				if (isDirty(note.id)) {
					return localById.get(note.id) ?? note
				}
				return note
			})
	}

	return {
		queue,
		beginSave,
		finishSave,
		markDeleting,
		restoreAfterDeleteError,
		mergeWithLocal,
	}
}
