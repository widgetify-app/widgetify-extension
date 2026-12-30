import type {
	UserInventoryItem,
	UserInventoryResponse,
} from '@/services/market/market.interface'

export const CUSTOM_TAB_TITLE_MAX_LENGTH = 60

function isBlank(char: string): boolean {
	const code = char.codePointAt(0) ?? 0
	return code < 0x20 || code === 0x7f || /\s/.test(char)
}

export function normalizeCustomTitle(raw: string, maxLength: number): string {
	const spaced = [...raw].map((char) => (isBlank(char) ? ' ' : char)).join('')
	return spaced.replace(/ +/g, ' ').trim().slice(0, maxLength).trim()
}

export function isCustomBrowserTitleItem(item: UserInventoryItem): boolean {
	return item.meta?.custom === true
}

export function findCustomBrowserTitle(
	inventory?: UserInventoryResponse
): UserInventoryItem | undefined {
	return inventory?.browser_titles?.find(isCustomBrowserTitleItem)
}
