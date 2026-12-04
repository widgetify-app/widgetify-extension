import { describe, expect, it } from 'bun:test'
import { panelCopy } from '../utils/panel-copy'

describe('panelCopy', () => {
	it('counts the gifts that wait', () => {
		expect(panelCopy({ kind: 'idle', available: 1 })).toEqual({
			title: 'یه هدیه برات رسیده',
			lines: ['ممنون که با ویجتیفای همراهی'],
		})
		expect(panelCopy({ kind: 'idle', available: 3 }).title).toBe(
			'۳ تا هدیه برات رسیده'
		)
	})

	it('has a title for the moment nothing waits', () => {
		expect(panelCopy({ kind: 'idle', available: 0 }).title).toBe('هدیه‌هات اینجاست')
	})

	it('says what a claim added, with the balance when it is known', () => {
		expect(
			panelCopy({
				kind: 'claimed',
				reward: { coins: 200, proDays: 0 },
				balance: 1440,
			})
		).toEqual({
			title: 'گرفتی',
			lines: ['۲۰۰ ویج‌کوین به حسابت اضافه شد', 'موجودی: ۱٬۴۴۰ ویج‌کوین'],
		})
	})

	it('leaves the balance out while it is unknown', () => {
		expect(
			panelCopy({
				kind: 'claimed',
				reward: { coins: 200, proDays: 0 },
				balance: undefined,
			}).lines
		).toEqual(['۲۰۰ ویج‌کوین به حسابت اضافه شد'])
	})

	it('leaves the balance out when the claim brought no coins', () => {
		expect(
			panelCopy({
				kind: 'claimed',
				reward: { coins: 0, proDays: 7 },
				balance: 1440,
			}).lines
		).toEqual(['۷ روز پرو به حسابت اضافه شد'])
	})

	it('adds no line when the claim came without a known reward', () => {
		expect(
			panelCopy({
				kind: 'claimed',
				reward: { coins: 0, proDays: 0 },
				balance: 1440,
			})
		).toEqual({ title: 'گرفتی', lines: [] })
	})

	it('says it was received before, with no reward and no balance', () => {
		expect(panelCopy({ kind: 'already' })).toEqual({
			title: 'قبلا گرفته بودیش',
			lines: [],
		})
	})

	it('says how many of the gifts a claim all brought', () => {
		expect(
			panelCopy({
				kind: 'claimAll',
				summary: { total: 3, count: 2, coins: 200, proDays: 7, retry: 1 },
			})
		).toEqual({
			title: '۲ تا از ۳ هدیه رو گرفتی',
			lines: ['۲۰۰ ویج‌کوین و ۷ روز پرو اضافه شد'],
		})
	})

	it('says all of them when everything was claimed', () => {
		expect(
			panelCopy({
				kind: 'claimAll',
				summary: { total: 3, count: 3, coins: 300, proDays: 0, retry: 0 },
			}).title
		).toBe('همه‌ی ۳ هدیه رو گرفتی')
	})

	it('says so when nothing was claimed', () => {
		expect(
			panelCopy({
				kind: 'claimAll',
				summary: { total: 3, count: 0, coins: 0, proDays: 0, retry: 3 },
			})
		).toEqual({ title: 'این بار هدیه‌ای گرفته نشد', lines: [] })
	})
})
