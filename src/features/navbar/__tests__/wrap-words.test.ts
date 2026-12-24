import { describe, expect, it } from 'bun:test'
import { wrapWords } from '../utils/wrap-words'

const wrap = (text: string, max: number) => wrapWords(text, max, (line) => line.length)

describe('wrapWords', () => {
	it('keeps a short title on one line and drops extra spaces', () => {
		expect(wrap(' one   two ', 20)).toEqual(['one two'])
	})

	it('breaks between words when the line is full', () => {
		expect(wrap('one two three', 7)).toEqual(['one two', 'three'])
	})

	it('cuts a word that is too long, so no line is wider than the note', () => {
		expect(wrap('a verylongword b', 5)).toEqual(['a', 'veryl', 'ongwo', 'rd b'])
		expect(wrap('abc', 0)).toEqual(['a', 'b', 'c'])
	})

	it('has no line for an empty title', () => {
		expect(wrap('  ', 5)).toEqual([])
	})
})
