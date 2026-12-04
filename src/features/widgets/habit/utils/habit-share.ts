import jalaliMoment from 'jalali-moment'
import { jalaliMonthDays } from '@/features/widgets/utils/jalali-month-days'
import type { Habit } from '@/services/habit/habit.interface'
import { habitDayReader, habitStats } from './habit-calendar'

type ShareDayState = 'done' | 'open' | 'future'

export interface HabitShareData {
	month: ShareDayState[]
	monthLabel: string
	monthName: string
	isCurrentMonth: boolean
	doneThisMonth: number
	daysSoFar: number
	streak: number
	bestStreak: number
	goldenDay: string | null
}

const GOLDEN_DAY_MINIMUM = 3

function longestRun(month: ShareDayState[]): number {
	let best = 0
	let run = 0

	for (const state of month) {
		run = state === 'done' ? run + 1 : 0
		best = Math.max(best, run)
	}

	return best
}

function goldenDay(days: string[], month: ShareDayState[]): string | null {
	const counts = new Map<string, number>()

	days.forEach((key, index) => {
		if (month[index] !== 'done') return
		const weekday = jalaliMoment(key, 'YYYY-MM-DD', 'en').locale('fa').format('dddd')
		counts.set(weekday, (counts.get(weekday) ?? 0) + 1)
	})

	const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1])
	const [top, runnerUp] = ranked

	if (!top || top[1] < GOLDEN_DAY_MINIMUM) return null
	if (runnerUp && runnerUp[1] === top[1]) return null

	return top[0]
}

export function habitShareData(
	habit: Habit,
	todayKey: string,
	monthsBack = 0
): HabitShareData {
	const today = jalaliMoment(todayKey, 'YYYY-MM-DD', 'en')
	const selected = today.clone().jDate(1).subtract(monthsBack, 'jMonth')
	const days = jalaliMonthDays(selected.jYear(), selected.jMonth() + 1)
	const endKey = monthsBack === 0 ? todayKey : days[days.length - 1]
	const { outcomeOn } = habitDayReader(habit, todayKey)

	const month = days.map((key): ShareDayState => {
		if (key > todayKey) return 'future'
		return outcomeOn(key).isDone ? 'done' : 'open'
	})

	return {
		month,
		monthLabel: selected.clone().locale('fa').format('jMMMM jYYYY'),
		monthName: selected.clone().locale('fa').format('jMMMM'),
		isCurrentMonth: monthsBack === 0,
		doneThisMonth: month.filter((state) => state === 'done').length,
		daysSoFar: monthsBack === 0 ? today.jDate() : days.length,
		streak: habitStats(habit, todayKey, endKey).currentStreak,
		bestStreak: longestRun(month),
		goldenDay: goldenDay(days, month),
	}
}
