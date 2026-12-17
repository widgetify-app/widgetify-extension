export const AUTO_THEME = 'auto'

export function resolveTheme(choice: string, systemPrefersDark: boolean): string {
	if (choice !== AUTO_THEME) return choice

	return systemPrefersDark ? 'dark' : 'light'
}
