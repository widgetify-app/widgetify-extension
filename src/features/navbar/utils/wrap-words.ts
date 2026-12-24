type Measure = (line: string) => number

function cutWord(word: string, maxWidth: number, measure: Measure): string[] {
	const pieces: string[] = []

	for (const letter of word) {
		const current = pieces.at(-1)

		if (current !== undefined && measure(current + letter) <= maxWidth) {
			pieces[pieces.length - 1] = current + letter
		} else {
			pieces.push(letter)
		}
	}

	return pieces
}

export function wrapWords(text: string, maxWidth: number, measure: Measure): string[] {
	const lines: string[] = []

	for (const word of text.split(/\s+/).filter(Boolean)) {
		const [start, ...rest] =
			measure(word) <= maxWidth ? [word] : cutWord(word, maxWidth, measure)
		const current = lines.at(-1)
		const longer = `${current} ${start}`

		if (current !== undefined && measure(longer) <= maxWidth) {
			lines[lines.length - 1] = longer
		} else {
			lines.push(start)
		}
		lines.push(...rest)
	}

	return lines
}
