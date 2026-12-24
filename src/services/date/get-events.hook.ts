import { getMainClient } from '@/services/api'
import { useQuery } from '@tanstack/react-query'
import { dateKeys } from '@/services/date/date.keys'

export interface FetchedEvent {
	isHoliday: boolean
	isPinned: boolean
	title: string
	day: number
	month: number
	icon: string | null //e.g https://.../icon.png|gif|jpg
}
export interface FetchedAllEvents {
	shamsiEvents: FetchedEvent[]
	gregorianEvents: FetchedEvent[]
	hijriEvents: FetchedEvent[]
}

export const useGetEvents = () => {
	return useQuery<FetchedAllEvents>({
		queryKey: dateKeys.events,
		queryFn: async () => getEvents(),
		retry: 0,
		staleTime: 10 * 60 * 1000,
	})
}

async function getEvents(): Promise<FetchedAllEvents> {
	const client = getMainClient()
	const { data } = await client.get<FetchedAllEvents>('/date/events')
	return data ?? []
}
