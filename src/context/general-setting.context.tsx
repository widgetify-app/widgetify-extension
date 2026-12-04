import type React from 'react'
import { createContext, useContext, useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { getFromStorage, setToStorage } from '@/common/storage'
import { shouldReduceMotion } from '@/context/utils/reduced-motion'
import { useUpdateExtensionSettings } from '@/services/extension/update-setting.hook'
import {
	type FetchedTimezone,
	getTimezones,
} from '@/services/timezone/get-timezones.hook'
import { useAuth } from './auth.context'

interface GeneralData {
	blurMode: boolean
	isOptimalMode: boolean
	analyticsEnabled: boolean
	selected_timezone: FetchedTimezone
	browserBookmarksEnabled: boolean
	browserTabsEnabled: boolean
	notificationSound: boolean
}

interface GeneralSettingContextType extends GeneralData {
	updateSetting: <K extends keyof GeneralData>(key: K, value: GeneralData[K]) => void
	setAnalyticsEnabled: (value: boolean) => void
	setTimezone: (value: FetchedTimezone) => void
	setBrowserBookmarksEnabled: (value: boolean) => void
	setBrowserTabsEnabled: (value: boolean, event?: React.MouseEvent) => void
}

const DEFAULT_SETTINGS: GeneralData = {
	blurMode: false,
	analyticsEnabled: import.meta.env.FIREFOX ? false : true,
	selected_timezone: {
		label: t('context.general.timezoneTehran'),
		value: 'Asia/Tehran',
		offset: '+03:30',
	},
	browserBookmarksEnabled: false,
	browserTabsEnabled: false,
	isOptimalMode: false,
	notificationSound: true,
}

const GeneralSettingContext = createContext<GeneralSettingContextType | null>(null)

export function GeneralSettingProvider({ children }: { children: React.ReactNode }) {
	const [settings, setSettings] = useState<GeneralData>(DEFAULT_SETTINGS)
	const [isInitialized, setIsInitialized] = useState(false)
	const [systemPrefersReducedMotion, setSystemPrefersReducedMotion] = useState(
		() =>
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
	)
	const { isAuthenticated, user } = useAuth()
	const { mutateAsync } = useUpdateExtensionSettings()

	useEffect(() => {
		if (typeof window === 'undefined' || !window.matchMedia) return

		const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
		const handler = (e: MediaQueryListEvent) => {
			setSystemPrefersReducedMotion(e.matches)
		}

		setSystemPrefersReducedMotion(mediaQuery.matches)
		mediaQuery.addEventListener('change', handler)
		return () => mediaQuery.removeEventListener('change', handler)
	}, [])

	const isOptimalModeActive = shouldReduceMotion(
		settings.isOptimalMode,
		systemPrefersReducedMotion
	)

	useEffect(() => {
		async function loadGeneralSettings() {
			try {
				const storedSettings = await getFromStorage('generalSettings')
				const [browserBookmarksEnabled, browserTabsEnabled] = await Promise.all([
					browserHasPermission(['bookmarks']),
					browserHasPermission(['tabGroups']),
				])

				if (storedSettings) {
					setSettings({
						...DEFAULT_SETTINGS,
						...storedSettings,
						selected_timezone:
							typeof storedSettings.selected_timezone === 'string'
								? DEFAULT_SETTINGS.selected_timezone
								: storedSettings.selected_timezone,
						browserBookmarksEnabled: browserBookmarksEnabled,
						browserTabsEnabled: browserTabsEnabled,
					})
				}
			} finally {
				setIsInitialized(true)
			}
		}

		loadGeneralSettings()
	}, [])

	useEffect(() => {
		const root = document.documentElement
		root.classList.toggle('optimal-mode', isOptimalModeActive)
		return () => root.classList.remove('optimal-mode')
	}, [isOptimalModeActive])

	useEffect(() => {
		async function getTimeZone() {
			if (user?.timeZone && user.timeZone !== settings?.selected_timezone?.value) {
				const timezones = await getTimezones()
				if (timezones?.length) {
					const matchingTimezone = timezones.find(
						(tz) => tz.value === user.timeZone
					)
					if (matchingTimezone) {
						updateSetting('selected_timezone', matchingTimezone)
					}
				}
			}
		}
		if (user) {
			getTimeZone()
		}
	}, [user])

	async function browserHasPermission(
		permissions: Browser.runtime.ManifestPermission[]
	) {
		try {
			return await browser.permissions.contains({ permissions })
		} catch {
			return false
		}
	}

	const updateSetting = <K extends keyof GeneralData>(
		key: K,
		value: GeneralData[K]
	) => {
		setSettings((prevSettings) => {
			const newSettings = {
				...prevSettings,
				[key]: value,
			}

			setToStorage('generalSettings', newSettings)
			return newSettings
		})
	}

	const setAnalyticsEnabled = (value: boolean) => {
		updateSetting('analyticsEnabled', value)
	}
	const setTimezone = async (value: FetchedTimezone) => {
		updateSetting('selected_timezone', value)
		if (isAuthenticated) {
			await mutateAsync({ timeZone: value.value })
		}
	}

	//#region [⚠️ Important note:]
	// In Firefox, browser.permissions.request can only be called directly
	// from a user input handler (like a click event).
	// Using async/await breaks this direct connection and Firefox throws an error.
	// Therefore, these functions are written entirely without async/await
	// and use Promise chaining instead.
	//#endregion
	const togglePermission =
		(
			permissions: Browser.runtime.ManifestPermission[],
			settingKey: keyof GeneralData,
			enableEvent: string,
			disableEvent: string
		) =>
		(value: boolean) => {
			if (import.meta.env.FIREFOX) {
				if (value) {
					browser.permissions
						.request({ permissions })
						.then((granted) => {
							if (granted) {
								updateSetting(settingKey, true)
								Analytics.event(enableEvent)
							}
						})
						.catch(console.error)
				} else {
					browser.permissions
						.remove({ permissions })
						.then(() => {
							updateSetting(settingKey, false)
							Analytics.event(disableEvent)
						})
						.catch(console.error)
				}
			} else {
				browser.permissions.contains({ permissions }).then((hasPermission) => {
					if (value) {
						browser.permissions
							.request({ permissions })
							.then((granted) => {
								if (granted) {
									updateSetting(settingKey, true)
									Analytics.event(enableEvent)
								}
							})
							.catch(console.error)
					} else {
						if (!hasPermission) {
							updateSetting(settingKey, false)
							return
						}

						Analytics.event(disableEvent)

						browser.permissions
							.remove({ permissions })
							.then(() => {
								updateSetting(settingKey, false)
							})
							.catch(() => {
								updateSetting(settingKey, false)
							})
					}
				})
			}
		}

	const setBrowserBookmarksEnabled = togglePermission(
		['bookmarks'],
		'browserBookmarksEnabled',
		'browser_bookmarks_enabled',
		'browser_bookmarks_disabled'
	)

	const setBrowserTabsEnabled = togglePermission(
		['tabGroups'],
		'browserTabsEnabled',
		'browser_tabs_enabled',
		'browser_tabs_disabled'
	)

	if (!isInitialized) {
		return null
	}
	const contextValue: GeneralSettingContextType = {
		blurMode: settings.blurMode,
		analyticsEnabled: settings.analyticsEnabled,
		selected_timezone:
			settings?.selected_timezone || DEFAULT_SETTINGS.selected_timezone,
		updateSetting,
		setAnalyticsEnabled,
		setTimezone,
		browserBookmarksEnabled: settings.browserBookmarksEnabled,
		setBrowserBookmarksEnabled,
		browserTabsEnabled: settings.browserTabsEnabled,
		setBrowserTabsEnabled,
		isOptimalMode: isOptimalModeActive,
		notificationSound: settings.notificationSound,
	}

	return (
		<GeneralSettingContext.Provider value={contextValue}>
			{children}
		</GeneralSettingContext.Provider>
	)
}

export function useGeneralSetting() {
	const context = useContext(GeneralSettingContext)

	if (!context) {
		throw new Error('useGeneralSetting must be used within a GeneralSettingProvider')
	}

	return context
}
