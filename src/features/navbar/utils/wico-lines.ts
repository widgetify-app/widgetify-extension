import type { MessageKey } from '@/common/i18n'

const LINES: MessageKey[] = [
	'navbar.wico.line.name',
	'navbar.wico.line.play',
	'navbar.wico.line.water',
	'navbar.wico.line.tired',
	'navbar.wico.line.news',
	'navbar.wico.line.here',
	'navbar.wico.line.smile',
]

const SNOWY_LINES: MessageKey[] = ['navbar.wico.line.snow', 'navbar.wico.line.cold']

export function wicoLines(isChristmas: boolean): MessageKey[] {
	return isChristmas ? [...LINES, ...SNOWY_LINES] : LINES
}

export function nextWicoLine(
	lines: MessageKey[],
	last: MessageKey | null,
	random: number
): MessageKey {
	const others = lines.filter((line) => line !== last)

	return others[Math.floor(random * others.length)]
}
