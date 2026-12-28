import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { isWallpaperRequest } from '../cache-config'

const worker = readFileSync('background/cache.ts', 'utf8')
const nothingLoadedYet = new Set<string>()

describe('the wallpaper route on a worker that just woke up', () => {
	it('looks in the saved copy before the settings are read', () => {
		for (const address of [
			'https://cdn.widgetapp.ir/wallpapers/a/b.jpeg',
			'https://cdn.widgetapp.ir/users/1/wallpapers/c.mp4',
		]) {
			expect(isWallpaperRequest(new URL(address), nothingLoadedYet)).toBe(true)
		}
	})

	it('still takes the active wallpaper of another address', () => {
		const address = 'https://files.example.com/a.jpg'

		expect(isWallpaperRequest(new URL(address), new Set([address]))).toBe(true)
		expect(isWallpaperRequest(new URL(address), nothingLoadedYet)).toBe(false)
	})

	it('leaves other CDN files to their own routes', () => {
		const address = new URL('https://cdn.widgetapp.ir/fonts/a.woff2')

		expect(isWallpaperRequest(address, nothingLoadedYet)).toBe(false)
	})

	it('only reads: the copy is written by setActiveWallpaper', () => {
		expect(worker).toContain('cacheWillUpdate: async () => null')
	})
})
