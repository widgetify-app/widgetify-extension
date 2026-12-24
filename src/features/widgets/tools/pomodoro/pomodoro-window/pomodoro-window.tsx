import { createPortal } from 'react-dom'
import { MiniTimer } from './components/mini-timer'
import { useFloatingWindow } from './hooks/use-floating-window'

export function PomodoroWindow() {
	const floating = useFloatingWindow()

	return floating
		? createPortal(<MiniTimer floating={floating} />, floating.document.body)
		: null
}
