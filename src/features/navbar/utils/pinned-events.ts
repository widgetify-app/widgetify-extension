import {
	getGregorianEvents,
	getHijriEvents,
	getShamsiEvents,
	type WidgetifyDate,
} from '@/common/utils/date-events'
import type { FetchedAllEvents } from '@/services/date/get-events.hook'

export function pinnedTitles(events: FetchedAllEvents, date: WidgetifyDate): string[] {
	return [
		...getShamsiEvents(events, date),
		...getHijriEvents(events, date),
		...getGregorianEvents(events, date),
	]
		.filter((event) => event.isPinned)
		.map((event) => event.title.trim())
		.filter(Boolean)
}
