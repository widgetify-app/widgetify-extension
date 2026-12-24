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

	it('gives a word that is too long a line of its own', () => {
		expect(wrap('a verylongword b', 5)).toEqual(['a', 'verylongword', 'b'])
	})

	it('has no line for an empty title', () => {
		expect(wrap('  ', 5)).toEqual([])
	})
})
