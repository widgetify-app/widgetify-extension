import { useEffect, useRef } from 'react'
import { getFromStorage, getMultipleFromStorage, setToStorage } from '@/common/storage'
import { callEvent } from '@/common/utils/call-event'
import { isFresh } from '@/common/utils/is-fresh'
import { whenIdle } from '@/common/utils/when-idle'
import type { StoredWallpaper, Wallpaper } from '@/common/types/wallpaper.interface'
import { useAuth } from '@/context/auth.context'
import { AUTO_THEME } from '@/context/utils/system-theme'
import { getAccountSync } from '@/services/extension/get-account-sync'
import type { UserInventoryItem } from '@/services/market/market.interface'
import { t } from '@/common/i18n'

const SYNC_EVERY_MS = 3 * 60 * 1000

export function useSyncAccount() {
	const { isAuthenticated } = useAuth()
	const initialSyncDoneRef = useRef(false)

	useEffect(() => {
		async function initialSync() {
			if (!isAuthenticated || initialSyncDoneRef.current) {
				return
			}

			initialSyncDoneRef.current = true

			await whenIdle()

			const lastSync = await getFromStorage('accountSyncAt')

			if (isFresh(lastSync, Date.now(), SYNC_EVERY_MS)) return

			if (await getAll()) await setToStorage('accountSyncAt', Date.now())
		}

		initialSync()
	}, [isAuthenticated])
}

async function getAll(): Promise<boolean> {
	try {
		const { wallpaper, theme, browserTitle, font, ui } = await getAccountSync()
		const store = await getMultipleFromStorage(['wallpaper', 'theme', 'appearance'])

		await Promise.all([
			processWallpaper(wallpaper, store?.wallpaper),
			processBrowserTitle(browserTitle),
		])

		processFont(font, store?.appearance)
		processTheme(theme, store?.theme as any)
		processUI(ui, store?.appearance)

		return true
	} catch {
		return false
	}
}

async function processWallpaper(
	wallpaper: Wallpaper,
	wallpaperStore: StoredWallpaper | undefined
) {
	try {
		if (!wallpaper) return

		if (wallpaper.id === 'custom-wallpaper' || wallpaper.isCustom) {
			const isSame =
				wallpaperStore?.id === 'custom-wallpaper' &&
				wallpaperStore?.src === wallpaper.src &&
				wallpaperStore?.type === wallpaper.type

			if (!isSame) {
				await setToStorage('customWallpaper', wallpaper)
				await setToStorage('wallpaper', wallpaper)
				callEvent('custom_wallpaper_sync', wallpaper)
				callEvent('wallpaper_change', wallpaper)
			}
			return
		}

		if (
			(wallpaper && wallpaperStore?.id !== wallpaper?.id) ||
			wallpaper?.src !== wallpaperStore?.src
		) {
			if (wallpaperStore?.id === 'custom-wallpaper') {
				return
			}

			await setToStorage('wallpaper', {
				...wallpaper,
			})
			callEvent('wallpaper_change', wallpaper)
		}
	} catch {}
}

async function processBrowserTitle(browserTitle: UserInventoryItem | null) {
	try {
		if (!browserTitle) return

		const pendingDeletes = await getFromStorage('pendingCustomTitleDeletes')
		if (pendingDeletes?.includes(browserTitle.id)) return

		const stored = await getFromStorage('browserTitle')
		const isCustom = browserTitle.meta?.custom === true
		if (
			stored?.id === browserTitle.id &&
			stored?.template === browserTitle.value &&
			Boolean(stored?.isCustom) === isCustom &&
			browserTitle.value === document.title
		) {
			return
		}

		await setToStorage('browserTitle', {
			id: browserTitle.id,
			name: browserTitle.name || t('navbar.sync.unnamed'),
			template: browserTitle.value,
			isCustom,
		})

		document.title = browserTitle.value
	} catch {}
}

function processTheme(theme: string | null, themeStore: string | undefined) {
	try {
		if (!theme) return
		if (themeStore === AUTO_THEME) return
		if (theme !== themeStore) {
			callEvent('theme_change', {
				theme,
				sync: true,
			})
		}
	} catch {}
}
function processFont(font: string | null, appearanceStore?: Record<string, any>) {
	try {
		if (!font) return
		const fontStore = appearanceStore?.fontFamily as string | undefined
		if (font !== fontStore) {
			callEvent('font_change', {
				font,
				sync: true,
			})
		}
	} catch {}
}
function processUI(ui: string | null, appearanceStore?: Record<string, any>) {
	try {
		if (!ui) return
		const uiStore = appearanceStore?.ui as string | undefined
		if (ui !== uiStore) {
			callEvent('ui_change', ui)
		}
	} catch {}
}
