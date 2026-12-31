import type { Bookmark } from '@/services/bookmark/bookmark.interface'
import type { StoredWallpaper, Wallpaper } from '../types/wallpaper.interface'
import type { Todo } from '@/services/todo/todo.interface'
import type { Page } from '@/context/page.context'

export const SETTINGS_TABS = [
	'account',
	'profile',
	'platforms',
	'vip',
	'pro',
	'tasks',
	'general',
	'notifications',
	'access',
	'appearance',
	'wallpapers',
	'shortcuts',
	'about',
] as const

export const PROFILE_TABS = ['friends', 'platforms', 'vip', 'pro'] as const

type SettingsTab = (typeof SETTINGS_TABS)[number]
type ProfileTab = (typeof PROFILE_TABS)[number]

export interface EventName {
	openSettings: SettingsTab | null
	todosChanged: Todo[]
	wallpaper_change: StoredWallpaper
	custom_wallpaper_sync: Wallpaper | null
	bookmarksChanged: Bookmark[]
	theme_change: {
		theme: string
		sync: boolean
	}
	auth_logout: null
	browser_title_change: {
		id: string
		name: string
		template: string
		sync: boolean
		isCustom?: boolean
	}

	// setting keys
	currencies_updated: {
		currencies: string[]
	}
	closeAllDropdowns: null
	openProfile?: ProfileTab
	openMarketModal?: {
		tab?: string
		filter?: string
	} | null
	font_change: {
		font: string
		sync: boolean
	}
	ui_change: string
	close_all_modals: null
	openWizardModal: null
	add_to_notifications: { id: string; node: React.ReactNode }
	remove_from_notifications: { id: string; ttl?: number }
	go_to_page: Page
	market_change_tab: string
	open_require_auth_modal: null
	toggle_miniApp_fullScreen: boolean
	close_friends_bottomSheet: null
	openFriends: { tab?: 'requests' } | null
	openGifts: { programId?: string; source?: 'card' } | null
	openFriendLook: { username: string; name: string }
	resetWallpaper: null
	openAddCustomWidgetModal:
		| { instanceId?: string; widgetId?: string; returnToSettings?: boolean }
		| null
		| undefined
	openWidgetCatalog: string
	openMiniApp: string
	openPresetLayoutsModal: null
	cancelWidgetDrag: null
}

export function callEvent<K extends keyof EventName>(eventName: K, data?: EventName[K]) {
	const event = new CustomEvent(eventName, { detail: data })
	window.dispatchEvent(event)
}

/**
 * Listens to a custom event on the window object.
 * @returns {function} - A function to remove the event listener.
 */
export function listenEvent<K extends keyof EventName>(
	eventName: K,
	callback: (data: EventName[K]) => void
): () => void {
	const handler = (event: CustomEvent<EventName[K]>) => {
		callback(event.detail)
	}

	window.addEventListener(eventName, handler as EventListener)

	return () => {
		window.removeEventListener(eventName, handler as EventListener)
	}
}
