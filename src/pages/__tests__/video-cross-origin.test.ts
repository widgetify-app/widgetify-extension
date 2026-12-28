import { describe, expect, it } from 'bun:test'
import { videoCrossOrigin } from '@/pages/utils/video-cross-origin'

describe('the video wallpaper request', () => {
	it('asks the CDN with CORS, like the copy the worker caches', () => {
		expect(videoCrossOrigin('https://cdn.widgetapp.ir/wallpapers/a/b.mp4')).toBe(
			'anonymous'
		)
	})

	it('stays a plain request for a host that may not allow CORS', () => {
		expect(videoCrossOrigin('https://files.example.com/a.mp4')).toBeNull()
		expect(videoCrossOrigin('https://cdn.widgetapp.ir.example.com/a.mp4')).toBeNull()
		expect(videoCrossOrigin('data:video/mp4;base64,AAAA')).toBeNull()
		expect(videoCrossOrigin('')).toBeNull()
	})
})
