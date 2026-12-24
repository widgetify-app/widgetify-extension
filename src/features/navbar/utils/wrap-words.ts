export function wrapWords(
	text: string,
	maxWidth: number,
	measure: (line: string) => number
): string[] {
	const lines: string[] = []

	for (const word of text.split(/\s+/).filter(Boolean)) {
		const current = lines.at(-1)
		const longer = `${current} ${word}`

		if (current !== undefined && measure(longer) <= maxWidth) {
			lines[lines.length - 1] = longer
		} else {
			lines.push(word)
		}
	}

	return lines
}
