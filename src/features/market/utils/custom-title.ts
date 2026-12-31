import type {
	UserInventoryItem,
	UserInventoryResponse,
} from '@/services/market/market.interface'

export const CUSTOM_TAB_TITLE_MAX_LENGTH = 60

function isBlank(char: string): boolean {
	const code = char.codePointAt(0) ?? 0
	return code < 0x20 || code === 0x7f || /\s/.test(char)
}

export function countCustomTitleChars(value: string): number {
	return Array.from(value).length
}

export function capCustomTitleInput(raw: string, maxLength: number): string {
	return Array.from(raw).slice(0, maxLength).join('')
}

export function normalizeCustomTitle(raw: string, maxLength: number): string {
	const spaced = Array.from(raw)
		.map((char) => (isBlank(char) ? ' ' : char))
		.join('')
	const collapsed = spaced.replace(/ +/g, ' ').trim()
	return Array.from(collapsed).slice(0, maxLength).join('').trim()
}

export function isCustomBrowserTitleItem(item: UserInventoryItem): boolean {
	return item.meta?.custom === true
}

export function findCustomBrowserTitles(
	inventory?: UserInventoryResponse
): UserInventoryItem[] {
	return (inventory?.browser_titles ?? []).filter(isCustomBrowserTitleItem)
}
