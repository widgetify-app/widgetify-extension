import type React from 'react'
import { createContext, useContext, useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { getFromStorage, setToStorage } from '@/common/storage'
import { listenEvent } from '@/common/utils/call-event'
import { useChangeTheme } from '@/services/extension/update-setting.hook'
import { useAuth } from './auth.context'
import { AUTO_THEME, resolveTheme } from './utils/system-theme'

interface ThemeContextType {
	theme: string
	themeChoice: string
	setTheme: (theme: string) => void
}
export enum Theme {
	Light = 'light',
	Dark = 'dark',
	Glass = 'glass',
	Icy = 'icy',
	Zarna = 'zarna',
}
const freeThemes = [Theme.Light, Theme.Dark, Theme.Glass, Theme.Icy, Theme.Zarna]

const DARK_QUERY = '(prefers-color-scheme: dark)'

const ThemeContext = createContext<ThemeContextType | null>(null)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
	const [themeChoice, setThemeChoice] = useState<string>('')
	const systemPrefersDark = usePrefersDark()
	const theme = resolveTheme(themeChoice, systemPrefersDark)
	const { isAuthenticated } = useAuth()
	const { mutateAsync } = useChangeTheme()
	async function loadTheme() {
		const theme = await getFromStorage('theme')
		return theme
	}

	useEffect(() => {
		loadTheme().then((stored) => {
			setThemeChoice(stored || Theme.Light)
		})

		const event = listenEvent('theme_change', ({ sync, theme: newTheme }) => {
			themeChangeHandler(newTheme, sync)
		})

		return () => {
			event()
		}
	}, [])

	useEffect(() => {
		if (theme) applyThemeToDom(theme)
	}, [theme])

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			const isT = event.key?.toLowerCase() === 't' || event.code === 'KeyT'

			if (event.altKey && isT && (event.ctrlKey || event.metaKey)) {
				const target = event.target as HTMLElement | null
				if (
					target &&
					(target.tagName === 'INPUT' ||
						target.tagName === 'TEXTAREA' ||
						target.isContentEditable)
				) {
					return
				}

				event.preventDefault()

				const currentIndex = freeThemes.indexOf(themeChoice as Theme)
				const nextIndex =
					currentIndex === -1 ? 0 : (currentIndex + 1) % freeThemes.length
				const nextTheme = freeThemes[nextIndex]
				setThemeCallback(nextTheme)
			}
		}

		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [themeChoice])

	const setThemeCallback = async (choice: string) => {
		themeChangeHandler(choice, true)
		if (choice === AUTO_THEME) {
			Analytics.event('theme_auto_selected')
			return
		}
		if (isAuthenticated) {
			await mutateAsync({ theme: choice })
		}
	}

	const themeChangeHandler = (choice: string, sync: boolean) => {
		setThemeChoice(choice)
		if (sync) setToStorage('theme', choice as any)

		Analytics.event('theme_change')
	}

	const contextValue: ThemeContextType = {
		theme,
		themeChoice,
		setTheme: setThemeCallback,
	}

	return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>
}

function usePrefersDark(): boolean {
	const [prefersDark, setPrefersDark] = useState(
		() => window.matchMedia(DARK_QUERY).matches
	)

	useEffect(() => {
		const media = window.matchMedia(DARK_QUERY)
		const onChange = (event: MediaQueryListEvent) => setPrefersDark(event.matches)

		setPrefersDark(media.matches)
		media.addEventListener('change', onChange)

		return () => media.removeEventListener('change', onChange)
	}, [])

	return prefersDark
}

export function useTheme() {
	const context = useContext(ThemeContext)

	if (!context) {
		throw new Error('useTheme must be used within a ThemeProvider')
	}

	return context
}

function applyThemeToDom(theme: string) {
	document.documentElement.setAttribute('data-theme', theme)
	if (!Object.values(Theme).includes(theme as Theme)) loadRemoteTheme(theme)
}

async function loadRemoteTheme(themeName: string) {
	const url = `https://cdn.widgetapp.ir/themes/${themeName}.css`

	const css = await fetch(url).then((r) => r.text())

	let style = document.getElementById('remote-theme')

	if (!style) {
		style = document.createElement('style')
		style.id = 'remote-theme'
		document.head.appendChild(style)
	}

	style.innerHTML = css

	document.documentElement.setAttribute('data-theme', themeName)
}
