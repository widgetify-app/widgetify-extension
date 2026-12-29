import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { getFromStorage, setToStorage, watchStorage } from '@/common/storage'
import { type ApiError, safeAwait } from '@/services/api'
import { translateError } from '@/common/utils/translate-error'
import { showToast } from '@/common/toast'
import { useGetNotes } from '@/services/note/get-notes.hook'
import { useAuth } from '@/context/auth.context'
import { useRemoveNote } from '@/services/note/delete-note.hook'
import { useUpsertNote } from '@/services/note/upsert-note.hook'
import type { FetchedNote } from '@/services/note/note.interface'
import { createNoteSaveQueue } from './utils/note-save-queue'
import { normalizeNote, normalizeNotes } from './utils/normalize-notes'

interface NotesContextType {
	notes: FetchedNote[]
	activeNoteId: string | null
	setActiveNoteId: (id: string | null) => void
	addNote: (initial?: Partial<FetchedNote>) => Promise<FetchedNote | null>
	updateNote: (id: string, updates: Partial<FetchedNote>) => void
	deleteNote: (id: string) => Promise<void>
	isSaving: boolean
	isCreatingNote: boolean
	isLoading: boolean
	isError: boolean
	isRefetching: boolean
	refetch: () => void
}

const SAVE_DEBOUNCE_MS = 500

const NotesContext = createContext<NotesContextType | undefined>(undefined)

export function NotesProvider({ children }: { children: ReactNode }) {
	const { isAuthenticated } = useAuth()
	const [notes, setNotes] = useState<FetchedNote[]>([])
	const [activeNoteId, setActiveNoteId] = useState<string | null>(null)
	const [isSaving, setIsSaving] = useState(false)
	const [isCreatingNote, setIsCreatingNote] = useState(false)
	const saveTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map())
	const saveQueueRef = useRef(createNoteSaveQueue())
	const activeRequestsRef = useRef(0)
	const isMountedRef = useRef(true)

	const changeActiveRequests = (delta: number) => {
		activeRequestsRef.current = Math.max(0, activeRequestsRef.current + delta)
		if (isMountedRef.current) setIsSaving(activeRequestsRef.current > 0)
	}

	const {
		data: fetchedNotes,
		refetch,
		dataUpdatedAt,
		isRefetching,
		isLoading,
		isError,
		isSuccess,
	} = useGetNotes(isAuthenticated)
	const { mutateAsync: removeNoteAsync } = useRemoveNote()
	const { mutateAsync: upsertNoteAsync } = useUpsertNote()

	useEffect(() => {
		isMountedRef.current = true
		return () => {
			isMountedRef.current = false
			for (const timer of saveTimersRef.current.values()) {
				clearTimeout(timer)
			}
			saveTimersRef.current.clear()
		}
	}, [])

	useEffect(() => {
		async function loadNotes() {
			const storedNotes = normalizeNotes(await getFromStorage('notes_data'))
			if (storedNotes.length > 0 && isMountedRef.current) {
				setNotes(storedNotes)
			}
		}

		loadNotes()
		return watchStorage('notes_data', (newVal) => {
			if (Array.isArray(newVal)) {
				setNotes(normalizeNotes(newVal))
			}
		})
	}, [])

	useEffect(() => {
		if (!isAuthenticated || !isSuccess) return

		sync(fetchedNotes || [], true)
	}, [dataUpdatedAt, isAuthenticated, isSuccess])

	const addNote = async (
		initial?: Partial<FetchedNote>
	): Promise<FetchedNote | null> => {
		if (isCreatingNote) return null

		setIsCreatingNote(true)

		const newNote: FetchedNote = {
			id: '',
			title: initial?.title || '',
			body: initial?.body || '',
			priority: initial?.priority,
			createdAt: Date.now(),
			updatedAt: Date.now(),
		}

		const [er, createdNote] = await safeAwait<ApiError, FetchedNote>(
			upsertNoteAsync(newNote)
		)

		if (isMountedRef.current) setIsCreatingNote(false)

		if (er) {
			if (isMountedRef.current) {
				showToast(translateError(er) as string, 'error')
			}
			return null
		}

		const note = normalizeNote(createdNote)
		if (isMountedRef.current) {
			setNotes((prev) => {
				const updated = [note, ...prev.filter((item) => item.id !== note.id)]
				setToStorage('notes_data', updated)
				return updated
			})
			setActiveNoteId(note.id)
		}
		Analytics.event('add_notes')
		return note
	}

	const updateNote = (id: string, updates: Partial<FetchedNote>) => {
		const isQueued = saveQueueRef.current.queue(id, updates)

		setNotes((prev) => {
			const updated = prev.map((n) => (n.id === id ? { ...n, ...updates } : n))
			setToStorage('notes_data', updated)
			return updated
		})

		if (!isQueued) return

		const pending = saveTimersRef.current.get(id)
		if (pending) clearTimeout(pending)

		const timer = setTimeout(async () => {
			saveTimersRef.current.delete(id)
			const save = saveQueueRef.current.beginSave(id)
			if (!save) return

			changeActiveRequests(1)
			Analytics.event('update_notes')

			const [error, updatedNote] = await safeAwait<ApiError, FetchedNote>(
				upsertNoteAsync(save.payload)
			)
			const shouldApply = saveQueueRef.current.finishSave(id, save.revision)
			changeActiveRequests(-1)

			if (!isMountedRef.current) return
			if (error) {
				const translatedError = translateError(error)
				if (typeof translatedError === 'string') {
					return showToast(translatedError, 'error')
				}
				const key = Object.keys(translatedError)[0]
				return showToast(`${key}: ${translatedError[key]}`, 'error')
			}

			if (!shouldApply) return

			setNotes((prev) => {
				const updated = prev.map((n) =>
					n.id === id ? normalizeNote(updatedNote) : n
				)
				setToStorage('notes_data', updated)
				return updated
			})
		}, SAVE_DEBOUNCE_MS)

		saveTimersRef.current.set(id, timer)
	}

	const onDeleteNote = async (id: string): Promise<any> => {
		const pending = saveTimersRef.current.get(id)
		if (pending) {
			clearTimeout(pending)
			saveTimersRef.current.delete(id)
		}
		saveQueueRef.current.markDeleting(id)
		changeActiveRequests(1)

		try {
			const [err] = await safeAwait(removeNoteAsync(id))
			if (err) {
				saveQueueRef.current.restoreAfterDeleteError(id)
				return showToast(translateError(err) as string, 'error')
			}

			showToast(t('widgets.notes.toast.deleted'), 'success')
			await refetch()
			Analytics.event('delete_notes')
			if (isMountedRef.current) {
				setActiveNoteId((prev) => (prev === id ? null : prev))
			}
		} finally {
			changeActiveRequests(-1)
		}
	}

	const sync = (data: FetchedNote[], syncLocal: boolean) => {
		const normalized = normalizeNotes(data)
		setNotes((prev) => {
			const merged = saveQueueRef.current.mergeWithLocal(normalized, prev)
			if (syncLocal) {
				setToStorage('notes_data', merged)
			}
			return merged
		})
	}

	return (
		<NotesContext.Provider
			value={{
				notes,
				activeNoteId,
				setActiveNoteId,
				addNote,
				updateNote,
				deleteNote: onDeleteNote,
				isSaving,
				isLoading,
				isError,
				isRefetching,
				refetch,
				isCreatingNote,
			}}
		>
			{children}
		</NotesContext.Provider>
	)
}

export function useNotes() {
	const context = useContext(NotesContext)
	if (context === undefined) {
		throw new Error('useNotes must be used within a NotesProvider')
	}
	return context
}
