import jalaliMoment from 'jalali-moment'
import { jalaliMonthDays } from '@/features/widgets/utils/jalali-month-days'
import type { Habit } from '@/services/habit/habit.interface'
import { type HabitLevel, habitDayReader, habitStats } from './habit-calendar'

type ShareDayState = 'done' | 'open' | 'future'

export interface HabitShareData {
	month: ShareDayState[]
	levels: HabitLevel[]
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
const DONE_LEVEL: HabitLevel = 3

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

	const outcomes = days.map((key) => (key > todayKey ? null : outcomeOn(key)))
	const month = outcomes.map((outcome): ShareDayState => {
		if (!outcome) return 'future'
		return outcome.isDone ? 'done' : 'open'
	})
	const levels = outcomes.map((outcome): HabitLevel => {
		if (!outcome) return 0
		return outcome.isDone && outcome.level < DONE_LEVEL ? DONE_LEVEL : outcome.level
	})

	return {
		month,
		levels,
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

export type HabitNickname =
	| 'justStarted'
	| 'nonStop'
	| 'marathon'
	| 'steady'
	| 'hardWorking'
	| 'persistent'
	| 'sometimes'
	| 'warmingUp'

const NICKNAME_RULES = {
	minimumDays: 5,
	nonStopDays: 7,
	marathonRun: 14,
	shares: [
		[0.8, 'steady'],
		[0.6, 'hardWorking'],
		[0.4, 'persistent'],
		[0.2, 'sometimes'],
	] as const,
}

export function habitNickname(data: HabitShareData): HabitNickname | null {
	const { doneThisMonth, daysSoFar, bestStreak } = data

	if (doneThisMonth === 0) return null
	if (daysSoFar < NICKNAME_RULES.minimumDays) return 'justStarted'
	if (doneThisMonth === daysSoFar && daysSoFar >= NICKNAME_RULES.nonStopDays) {
		return 'nonStop'
	}
	if (bestStreak >= NICKNAME_RULES.marathonRun) return 'marathon'

	const share = doneThisMonth / daysSoFar
	const match = NICKNAME_RULES.shares.find(([minimum]) => share >= minimum)

	return match ? match[1] : 'warmingUp'
}
