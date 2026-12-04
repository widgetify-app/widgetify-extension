import { describe, expect, it } from 'bun:test'
import { type Habit, HabitComparison } from '@/services/habit/habit.interface'
import { shiftDay } from '../utils/habit-calendar'
import { type HabitShareData, habitNickname, habitShareData } from '../utils/habit-share'

const TODAY = '2026-11-14'

function habit(
	marks: [number, number, boolean][],
	overrides: Partial<Habit> = {}
): Habit {
	const calendarData: Habit['calendarData'] = {}

	for (const [daysAgo, value, isDone] of marks) {
		const key = shiftDay(TODAY, -daysAgo)
		const month = key.slice(0, 7)

		calendarData[month] = { ...calendarData[month], [key]: { value, isDone } }
	}

	return {
		target: 4,
		comparison: HabitComparison.AT_LEAST,
		today: { date: '', value: 0, isDone: false },
		calendarData,
		...overrides,
	} as Habit
}

function month(
	doneThisMonth: number,
	daysSoFar: number,
	bestStreak = Math.min(doneThisMonth, 3)
): HabitShareData {
	return {
		month: [],
		levels: [],
		monthLabel: '',
		monthName: '',
		isCurrentMonth: true,
		doneThisMonth,
		daysSoFar,
		streak: 0,
		bestStreak,
		goldenDay: null,
	}
}

describe('habitNickname', () => {
	it('gives no nickname to a month with nothing done', () => {
		expect(habitNickname(month(0, 20))).toBeNull()
	})

	it('waits for five days before judging the month', () => {
		expect(habitNickname(month(4, 4, 4))).toBe('justStarted')
	})

	it('rewards a full month of at least a week', () => {
		expect(habitNickname(month(7, 7, 7))).toBe('nonStop')
		expect(habitNickname(month(6, 6, 6))).not.toBe('nonStop')
	})

	it('rewards a run of two weeks before the share of days', () => {
		expect(habitNickname(month(15, 25, 14))).toBe('marathon')
	})

	it('names the month by its share of done days', () => {
		expect(habitNickname(month(16, 20))).toBe('steady')
		expect(habitNickname(month(12, 20))).toBe('hardWorking')
		expect(habitNickname(month(8, 20))).toBe('persistent')
		expect(habitNickname(month(4, 20))).toBe('sometimes')
		expect(habitNickname(month(3, 20))).toBe('warmingUp')
	})
})

describe('habitShareData', () => {
	it('exports the preceding Jalali month with its own end-of-month streak', () => {
		const data = habitShareData(
			habit([
				[23, 4, true],
				[24, 4, true],
				[0, 4, true],
			]),
			TODAY,
			1
		)
		expect(data.month).toHaveLength(30)
		expect(data.daysSoFar).toBe(30)
		expect(data.month.slice(-2)).toEqual(['done', 'done'])
		expect(data.streak).toBe(2)
		expect(data.isCurrentMonth).toBe(false)
		expect(data.monthLabel).toContain('مهر')
	})

	it('shows each day of the current Jalali month and marks future days', () => {
		const data = habitShareData(habit([]), TODAY)

		expect(data.month).toHaveLength(30)
		expect(data.daysSoFar).toBe(23)
		expect(data.month.slice(21, 24)).toEqual(['open', 'open', 'future'])
		expect(data.streak).toBe(0)
	})

	it('counts the streak and the successful days', () => {
		const data = habitShareData(
			habit([
				[0, 4, true],
				[1, 4, true],
				[2, 4, true],
				[5, 4, true],
				[23, 4, true],
				[-1, 4, true],
			]),
			TODAY
		)

		expect(data.streak).toBe(3)
		expect(data.doneThisMonth).toBe(4)
	})

	it('names the month without the year', () => {
		expect(habitShareData(habit([]), TODAY).monthName).toBe('آبان')
		expect(habitShareData(habit([]), TODAY, 1).monthName).toBe('مهر')
	})

	it('finds the longest run of done days inside the month', () => {
		const data = habitShareData(
			habit([
				[0, 4, true],
				[2, 4, true],
				[3, 4, true],
				[4, 4, true],
				[5, 4, true],
				[30, 4, true],
				[31, 4, true],
				[32, 4, true],
				[33, 4, true],
				[34, 4, true],
			]),
			TODAY
		)

		expect(data.bestStreak).toBe(4)
		expect(data.streak).toBe(1)
	})

	it('names the weekday with the most done days when it clearly leads', () => {
		const data = habitShareData(
			habit([
				[0, 4, true],
				[7, 4, true],
				[14, 4, true],
				[1, 4, true],
			]),
			TODAY
		)

		expect(data.goldenDay).toBe('شنبه')
	})

	it('names no weekday when it leads by a tie or by fewer than three days', () => {
		const tied = habitShareData(
			habit([
				[0, 4, true],
				[7, 4, true],
				[14, 4, true],
				[1, 4, true],
				[8, 4, true],
				[15, 4, true],
			]),
			TODAY
		)
		const few = habitShareData(
			habit([
				[0, 4, true],
				[7, 4, true],
			]),
			TODAY
		)

		expect(tied.goldenDay).toBeNull()
		expect(few.goldenDay).toBeNull()
	})

	it('grades each day by the logged amount, like the detail chart', () => {
		const data = habitShareData(
			habit([
				[0, 6, true],
				[1, 4, true],
				[2, 2, false],
				[3, 1, false],
				[5, 0, true],
			]),
			TODAY
		)

		expect(data.levels.slice(17, 23)).toEqual([3, 0, 1, 2, 3, 4])
		expect(data.levels.slice(23)).toEqual([0, 0, 0, 0, 0, 0, 0])
	})

	it('marks only days that met the target or were flagged done', () => {
		const data = habitShareData(
			habit([
				[0, 1, false],
				[1, 2, false],
				[2, 4, true],
				[3, 6, true],
			]),
			TODAY
		)

		expect(data.month.slice(19, 23)).toEqual(['done', 'done', 'open', 'open'])
	})
})
