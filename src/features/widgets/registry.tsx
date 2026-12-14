import { BookmarkProvider } from '@/features/widgets/bookmark/bookmark.context'
import { CurrencyProvider } from '@/features/widgets/currency.context'
import { DateProvider } from '@/features/widgets/date.context'
import { WidgetContainer } from './components/widget-container'
import { WidgetTabKeys } from '@/features/widgets/types'
import { type ComponentType, useSyncExternalStore } from 'react'
import { lazyView } from '@/common/utils/lazy-view'
import { PartnerPreview } from './components/partner-preview'
import { WidgetUnavailableTile } from './components/widget-unavailable'
import { partnerCatalogStore } from './utils/partner-catalog/partner-catalog-store'
import {
	type PartnerNodes,
	buildWidgetRegistry,
	unavailableDefinition,
} from './utils/partner-catalog/partner-definitions'
import {
	type StoredWidget,
	type WidgetDefinition,
	WidgetKeys,
} from './utils/layout-engine/types'

function lazyNamed<T extends ComponentType<any>>(
	load: () => Promise<Record<string, any>>,
	name: string
) {
	return lazyView(() => load().then((m) => m[name] as T))
}

const BookmarksList = lazyNamed(
	() => import('@/features/widgets/bookmark/bookmark.widget'),
	'BookmarksList'
)
const SearchLayout = lazyNamed(
	() => import('@/features/widgets/search/search.widget'),
	'SearchLayout'
)
const ComboWidget = lazyNamed(
	() => import('@/features/widgets/combo-widget/combo-widget.widget'),
	'ComboWidget'
)
const NetworkLayout = lazyNamed(
	() => import('@/features/widgets/network/network.widget'),
	'NetworkLayout'
)
const NewsLayout = lazyNamed(
	() => import('@/features/widgets/news/news.widget'),
	'NewsLayout'
)
const ToolsLayout = lazyNamed(
	() => import('@/features/widgets/tools/tools.widget'),
	'ToolsLayout'
)
const WeatherLayout = lazyNamed(
	() => import('@/features/widgets/weather/weather.widget'),
	'WeatherLayout'
)
const WigiArzLayout = lazyNamed(
	() => import('@/features/widgets/wigi-arz/wigi-arz.widget'),
	'WigiArzLayout'
)
const YadkarWidget = lazyNamed(
	() => import('@/features/widgets/yadkar/yadkar.widget'),
	'YadkarWidget'
)
const HabitsLayout = lazyNamed(
	() => import('@/features/widgets/habit/habit.widget'),
	'HabitsLayout'
)
const ClockWidget = lazyNamed(() => import('./clock/clock.widget'), 'ClockWidget')
const PetWidget = lazyNamed(() => import('./pet/pet.widget'), 'PetWidget')
const TransparentClockWidget = lazyNamed(
	() => import('./transparent-clock/transparent-clock.widget'),
	'TransparentClockWidget'
)
const MoodTrackerWidget = lazyNamed(
	() => import('./mood-tracker/mood-tracker.widget'),
	'MoodTrackerWidget'
)
const PhotoWidget = lazyNamed(() => import('./photo/photo.widget'), 'PhotoWidget')
const GoogleCalendarWidget = lazyNamed(
	() => import('./google-calendar/google-calendar.widget'),
	'GoogleCalendarWidget'
)
const TodosLayout = lazyNamed(() => import('./todos/todos.widget'), 'TodosLayout')
const PartnerWidget = lazyNamed(
	() => import('./partner-widget/partner-widget.widget'),
	'PartnerWidget'
)
const CalendarLayout = lazyView(() =>
	import('@/features/widgets/calendar/calendar.widget').then((m) => m.default)
)
const DotCalendarWidget = lazyNamed(
	() => import('./dot-calendar/dot-calendar.widget'),
	'DotCalendarWidget'
)
const NotesCanvasWidget = lazyNamed(
	() => import('./notes/notes.widget'),
	'NotesCanvasWidget'
)

const WIDGET_VIEWS: Record<WidgetKeys, { preload: () => Promise<unknown> }> = {
	[WidgetKeys.search]: SearchLayout,
	[WidgetKeys.bookmarks]: BookmarksList,
	[WidgetKeys.pet]: PetWidget,
	[WidgetKeys.clock]: ClockWidget,
	[WidgetKeys.calendar]: CalendarLayout,
	[WidgetKeys.googleCalendar]: GoogleCalendarWidget,
	[WidgetKeys.weather]: WeatherLayout,
	[WidgetKeys.comboWidget]: ComboWidget,
	[WidgetKeys.yadKar]: YadkarWidget,
	[WidgetKeys.tools]: ToolsLayout,
	[WidgetKeys.arzLive]: WigiArzLayout,
	[WidgetKeys.news]: NewsLayout,
	[WidgetKeys.network]: NetworkLayout,
	[WidgetKeys.HabitTracker]: HabitsLayout,
	[WidgetKeys.todos]: TodosLayout,
	[WidgetKeys.notes]: NotesCanvasWidget,
	[WidgetKeys.transparentClock]: TransparentClockWidget,
	[WidgetKeys.moodTracker]: MoodTrackerWidget,
	[WidgetKeys.photo]: PhotoWidget,
	[WidgetKeys.dotCalendar]: DotCalendarWidget,
}

export function preloadWidgets(widgetIds: string[]) {
	const views: Record<string, { preload: () => Promise<unknown> }> = WIDGET_VIEWS
	return Promise.allSettled(
		widgetIds.map((id) => (views[id] ?? PartnerWidget).preload())
	)
}

const WIDGET_DEFINITIONS: Record<WidgetKeys, WidgetDefinition> = {
	[WidgetKeys.search]: {
		id: WidgetKeys.search,
		label: 'widgets.registry.search.label',

		emoji: '🔍',
		icon: 'search',
		category: 'productivity',
		allowedSizes: [
			{ w: 2, h: 1, isVipOnly: true },
			{ w: 4, h: 1 },
		],
		defaultSize: { w: 4, h: 1 },
		canDuplicate: false,
		node: (_instanceId, size) => <SearchLayout size={size} />,
	},
	[WidgetKeys.bookmarks]: {
		id: WidgetKeys.bookmarks,
		label: 'widgets.registry.bookmarks.label',

		emoji: '🔖',
		icon: 'outlineBookmark',
		category: 'productivity',
		allowedSizes: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
			{ w: 2, h: 4 },
			{ w: 4, h: 1 },
			{ w: 4, h: 2 },
		],
		defaultSize: { w: 4, h: 2 },
		canDuplicate: true,
		node: (instanceId, size) => (
			<BookmarkProvider>
				<BookmarksList size={size} instanceId={instanceId} />
			</BookmarkProvider>
		),
	},
	[WidgetKeys.pet]: {
		id: WidgetKeys.pet,
		label: 'widgets.registry.pet.label',

		menuLabel: 'widgets.pet.section.pet',

		emoji: '🐾',
		icon: 'paw',
		category: 'lifestyle',
		allowedSizes: [{ w: 2, h: 1 }],
		defaultSize: { w: 2, h: 1 },
		settingsTab: WidgetTabKeys.Pet,
		canDuplicate: true,
		node: (instanceId, _size, meta) => (
			<PetWidget instanceId={instanceId} meta={meta} />
		),
	},
	[WidgetKeys.clock]: {
		id: WidgetKeys.clock,
		label: 'widgets.clock.title',

		emoji: '🕒',
		icon: 'clock',
		category: 'time',
		allowedSizes: [
			{ w: 2, h: 1 },
			{ w: 1, h: 1 },
		],
		defaultSize: { w: 2, h: 1 },
		variants: [
			{
				id: 'digital',
				label: 'widgets.registry.variant.clock.digital',

				size: { w: 2, h: 1 },
				meta: { variant: 'digital' },
			},
			{
				id: 'flip',
				label: 'widgets.registry.variant.clock.flip',

				size: { w: 2, h: 1 },
				meta: { variant: 'flip' },
				isVipOnly: true,
			},
			{
				id: 'digital-vertical',
				label: 'widgets.registry.variant.clock.digital-vertical',

				size: { w: 1, h: 1 },
				meta: { variant: 'digital-vertical' },
			},
			{
				id: 'analog',
				label: 'widgets.registry.variant.clock.analog',

				size: { w: 1, h: 1 },
				meta: { variant: 'analog' },
				isVipOnly: true,
			},
		],
		canDuplicate: false,
		node: (_instanceId, size, meta) => <ClockWidget size={size} meta={meta} />,
	},
	[WidgetKeys.calendar]: {
		id: WidgetKeys.calendar,
		label: 'widgets.registry.calendar.label',

		emoji: '📅',
		icon: 'calendarDays',
		category: 'time',
		order: 0,
		canToggle: true,
		popular: true,
		allowedSizes: [
			{ w: 1, h: 1, isVipOnly: false },
			{ w: 2, h: 1, isVipOnly: true },
			{ w: 2, h: 3 },
		],
		defaultSize: { w: 2, h: 3 },
		canDuplicate: true,
		settingsTab: WidgetTabKeys.calendar_settings,
		node: (_instanceId, size, meta) => (
			<DateProvider>
				<CalendarLayout size={size} meta={meta} />
			</DateProvider>
		),
	},
	[WidgetKeys.googleCalendar]: {
		id: WidgetKeys.googleCalendar,
		label: 'widgets.registry.googleCalendar.label',

		emoji: '📆',
		icon: 'googleG',
		category: 'time',
		order: 1,
		canToggle: true,
		popular: true,
		allowedSizes: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
			{ w: 2, h: 3 },
		],
		defaultSize: { w: 2, h: 3 },
		variants: [
			{
				id: 'schedule',
				label: 'widgets.registry.variant.googleCalendar.schedule',

				size: { w: 2, h: 3 },
				meta: { variant: 'schedule' },
			},
			{
				id: 'timeline',
				label: 'widgets.registry.variant.googleCalendar.timeline',

				size: { w: 2, h: 3 },
				meta: { variant: 'timeline' },
			},
			{
				id: 'agenda',
				label: 'widgets.registry.variant.googleCalendar.agenda',

				size: { w: 2, h: 3 },
				isVipOnly: true,
				meta: { variant: 'agenda' },
			},
			{
				id: 'compact-2x1',
				label: 'widgets.registry.variant.googleCalendar.compact-2x1',

				size: { w: 2, h: 1 },
				isVipOnly: true,
				meta: { variant: 'compact-2x1' },
			},
			{
				id: 'compact-1x1',
				label: 'widgets.registry.variant.googleCalendar.compact-1x1',

				size: { w: 1, h: 1 },
				isVipOnly: true,
				meta: { variant: 'compact-1x1' },
			},
		],
		canDuplicate: false,
		node: (_instanceId, size, meta) => (
			<DateProvider>
				<GoogleCalendarWidget size={size} meta={meta} />
			</DateProvider>
		),
	},
	[WidgetKeys.weather]: {
		id: WidgetKeys.weather,
		label: 'widgets.registry.weather.label',

		emoji: '🌤️',
		icon: 'cloudSun',
		category: 'info',
		order: 3,
		canToggle: true,
		allowedSizes: [
			{ w: 1, h: 1, isVipOnly: true },
			{ w: 2, h: 1 },
			{ w: 2, h: 2, isVipOnly: true },
			{ w: 2, h: 3 },
		],
		defaultSize: { w: 2, h: 3 },
		settingsTab: WidgetTabKeys.weather_settings,
		canDuplicate: false,
		node: (_instanceId, size) => <WeatherLayout size={size} />,
	},
	[WidgetKeys.comboWidget]: {
		id: WidgetKeys.comboWidget,
		label: 'widgets.registry.comboWidget.label',

		menuLabel: 'widgets.combo.menuLabel',

		emoji: '🔗',
		icon: 'link',
		category: 'info',
		order: 4,
		canToggle: true,
		popular: true,
		allowedSizes: [{ w: 2, h: 3 }],
		defaultSize: { w: 2, h: 3 },
		settingsTab: WidgetTabKeys.combo_settings,
		canDuplicate: false,
		node: () => (
			<CurrencyProvider>
				<ComboWidget />
			</CurrencyProvider>
		),
	},
	[WidgetKeys.yadKar]: {
		id: WidgetKeys.yadKar,
		label: 'widgets.registry.yadKar.label',

		emoji: '📒',
		icon: 'notebook',
		category: 'productivity',
		order: 1,
		canToggle: true,
		allowedSizes: [
			{ w: 2, h: 3 },
			{ w: 2, h: 6, isVipOnly: true },
			{ w: 4, h: 3, isVipOnly: true },
		],
		defaultSize: { w: 2, h: 3 },
		canDuplicate: false,
		node: (_instanceId, size) => <YadkarWidget size={size} />,
	},
	[WidgetKeys.tools]: {
		id: WidgetKeys.tools,
		label: 'widgets.registry.tools.label',

		emoji: '🧰',
		icon: 'briefcase',
		category: 'productivity',
		order: 2,
		canToggle: true,
		allowedSizes: [
			{ w: 2, h: 1, isVipOnly: true },
			{ w: 2, h: 3 },
		],
		defaultSize: { w: 2, h: 3 },
		canDuplicate: false,

		node: (_instanceId, size) => {
			return <ToolsLayout size={size} />
		},
	},
	[WidgetKeys.arzLive]: {
		id: WidgetKeys.arzLive,
		label: 'widgets.registry.arzLive.label',

		emoji: '💰',
		icon: 'coin',
		category: 'info',
		order: 5,
		canToggle: true,
		allowedSizes: [
			{ w: 1, h: 1, isVipOnly: true },
			{ w: 2, h: 3 },
		],
		defaultSize: { w: 2, h: 3 },
		settingsTab: WidgetTabKeys.wigiArz,
		variants: [
			{
				id: 'list',
				label: 'widgets.registry.variant.arzLive.list',

				size: { w: 2, h: 3 },
				meta: { variant: 'list' },
			},
			{
				id: 'compact',
				label: 'widgets.registry.variant.arzLive.compact',

				size: { w: 1, h: 1 },
				meta: { currencyCode: 'USD', variant: 'compact' },
				isVipOnly: true,
			},
		],
		canDuplicate: true,
		node: (instanceId, size, meta) => (
			<CurrencyProvider>
				<WigiArzLayout size={size} meta={meta} instanceId={instanceId} />
			</CurrencyProvider>
		),
	},
	[WidgetKeys.news]: {
		id: WidgetKeys.news,
		label: 'widgets.registry.news.label',

		emoji: '📰',
		icon: 'outlineNewspaper',
		category: 'info',
		order: 6,
		canToggle: true,
		allowedSizes: [{ w: 2, h: 3 }],
		defaultSize: { w: 2, h: 3 },
		settingsTab: WidgetTabKeys.news_settings,
		canDuplicate: false,
		node: () => <NewsLayout />,
	},
	[WidgetKeys.network]: {
		id: WidgetKeys.network,
		label: 'widgets.registry.network.label',

		emoji: '🌐',
		icon: 'wifi',
		category: 'productivity',
		order: 7,
		canToggle: true,
		allowedSizes: [
			{ w: 1, h: 1, isVipOnly: true },
			{ w: 2, h: 1, isVipOnly: true },
			{ w: 2, h: 3 },
		],
		defaultSize: { w: 2, h: 3 },
		canDuplicate: false,
		node: (_instanceId, size) => <NetworkLayout size={size} />,
	},
	[WidgetKeys.HabitTracker]: {
		id: WidgetKeys.HabitTracker,
		label: 'widgets.registry.HabitTracker.label',

		emoji: '🎯',
		icon: 'target',
		category: 'productivity',
		order: 8,
		canToggle: true,
		isBeta: false,
		allowedSizes: [
			{ w: 2, h: 1 },
			{ w: 2, h: 3 },
			{ w: 2, h: 6, isVipOnly: true },
			{ w: 4, h: 3, isVipOnly: true },
		],
		defaultSize: { w: 2, h: 3 },
		canDuplicate: false,
		node: (_instanceId, size) => <HabitsLayout size={size} />,
	},
	[WidgetKeys.todos]: {
		id: WidgetKeys.todos,
		label: 'widgets.registry.todos.label',

		emoji: '✅',
		icon: 'taskList',
		category: 'productivity',
		allowedSizes: [
			{ w: 2, h: 1 },
			{ w: 2, h: 3 },
			{ w: 2, h: 6, isVipOnly: true },
			{ w: 4, h: 3, isVipOnly: true },
		],
		defaultSize: { w: 2, h: 3 },
		canDuplicate: true,
		node: (_instanceId, size) => (
			<WidgetContainer
				contentClassName={size.h === 1 ? 'px-3 py-2.5 gap-1.5' : 'p-3 gap-2'}
			>
				<TodosLayout size={size} />
			</WidgetContainer>
		),
	},
	[WidgetKeys.notes]: {
		id: WidgetKeys.notes,
		label: 'widgets.registry.notes.label',

		emoji: '📝',
		icon: 'edit',
		category: 'productivity',
		allowedSizes: [
			{ w: 2, h: 3 },
			{ w: 2, h: 2, isVipOnly: true },
			{ w: 4, h: 3, isVipOnly: true },
			{ w: 2, h: 6, isVipOnly: true },
		],
		defaultSize: { w: 2, h: 3 },
		variants: [
			{
				id: 'list',
				label: 'widgets.registry.variant.notes.list',

				size: { w: 2, h: 3 },
				meta: { variant: 'list' },
			},
			{
				id: 'sticky',
				label: 'widgets.registry.variant.notes.sticky',

				size: { w: 2, h: 2 },
				isVipOnly: true,
				meta: { variant: 'sticky' },
			},
			{
				id: 'board',
				label: 'widgets.registry.variant.notes.board',

				size: { w: 4, h: 3 },
				isVipOnly: true,
				meta: { variant: 'board' },
			},
			{
				id: 'panel',
				label: 'widgets.registry.variant.notes.panel',

				size: { w: 2, h: 6 },
				isVipOnly: true,
				meta: { variant: 'panel' },
			},
		],
		canDuplicate: true,
		node: (instanceId, size, meta) => (
			<NotesCanvasWidget size={size} meta={meta} instanceId={instanceId} />
		),
	},
	[WidgetKeys.transparentClock]: {
		id: WidgetKeys.transparentClock,
		label: 'widgets.registry.transparentClock.label',

		emoji: '🕒',
		icon: 'clock',
		category: 'time',
		allowedSizes: [
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
			{ w: 4, h: 2 },
		],
		defaultSize: { w: 2, h: 2 },
		variants: [
			{
				id: 'persian',
				label: 'widgets.registry.variant.transparentClock.persian',

				size: { w: 2, h: 2 },
				meta: { variant: 'persian' },
			},
			{
				id: 'english',
				label: 'widgets.registry.variant.transparentClock.english',

				size: { w: 2, h: 2 },
				meta: { variant: 'english' },
			},
		],
		canDuplicate: false,
		isVipOnly: false,
		canResize: true,
		node: (instanceId, size, meta) => (
			<TransparentClockWidget instanceId={instanceId} size={size} meta={meta} />
		),
	},
	[WidgetKeys.moodTracker]: {
		id: WidgetKeys.moodTracker,
		label: 'widgets.registry.moodTracker.label',

		menuLabel: 'widgets.moodTracker.aria',

		emoji: '🥰',
		icon: 'mood',
		category: 'lifestyle',
		isVipOnly: false,
		allowedSizes: [
			{ w: 1, h: 1 },
			{ w: 2, h: 1 },
		],
		defaultSize: { w: 2, h: 1 },
		canDuplicate: false,
		node: (_instanceId, size) => <MoodTrackerWidget size={size} />,
	},
	[WidgetKeys.photo]: {
		id: WidgetKeys.photo,
		label: 'widgets.photo.title',

		emoji: '🖼️',
		icon: 'image',
		category: 'lifestyle',
		isVipOnly: false,
		allowedSizes: [
			{ w: 1, h: 1, isVipOnly: true },
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
			{ w: 2, h: 4 },
		],
		defaultSize: { w: 2, h: 2 },
		canDuplicate: true,
		node: (instanceId, size, meta) => (
			<PhotoWidget size={size} meta={meta} instanceId={instanceId} />
		),
	},
	[WidgetKeys.dotCalendar]: {
		id: WidgetKeys.dotCalendar,
		label: 'widgets.registry.dotCalendar.label',

		menuLabel: 'widgets.registry.dotCalendar.menuLabel',

		emoji: '⏳',
		icon: 'calendarRange',
		category: 'time',
		allowedSizes: [
			{ w: 2, h: 1 },
			{ w: 2, h: 2 },
		],
		defaultSize: { w: 2, h: 2 },
		variants: [
			{
				id: 'year',
				label: 'widgets.registry.variant.dotCalendar.year',

				size: { w: 2, h: 2 },
				meta: { variant: 'year' },
			},
			{
				id: 'year-count',
				label: 'widgets.registry.variant.dotCalendar.year-count',

				size: { w: 2, h: 1 },
				meta: { variant: 'year' },
			},
			{
				id: 'goal',
				label: 'widgets.registry.variant.dotCalendar.goal',

				size: { w: 2, h: 2 },
				meta: { variant: 'goal' },
				isVipOnly: true,
			},
			{
				id: 'goal-count',
				label: 'widgets.registry.variant.dotCalendar.goal-count',

				size: { w: 2, h: 1 },
				meta: { variant: 'goal' },
				isVipOnly: true,
			},
		],
		canResize: true,
		settingsTab: WidgetTabKeys.dot_calendar_settings,
		hasSettings: (meta) =>
			typeof meta === 'object' &&
			meta !== null &&
			(meta as { variant?: unknown }).variant === 'goal',
		canDuplicate: true,
		node: (instanceId, size, meta) => (
			<DotCalendarWidget instanceId={instanceId} size={size} meta={meta} />
		),
	},
}

const partnerNodes: PartnerNodes = {
	widget: (widgetKey) => (instanceId, size, meta) => (
		<PartnerWidget
			widgetKey={widgetKey}
			instanceId={instanceId}
			size={size}
			meta={meta}
		/>
	),
	preview: (item) => () => <PartnerPreview item={item} />,
}

const unavailableNode: WidgetDefinition['node'] = (instanceId) => (
	<WidgetUnavailableTile instanceId={instanceId} />
)

let cachedRegistry: {
	items: ReturnType<typeof partnerCatalogStore.get>['items']
	registry: Record<string, WidgetDefinition>
} | null = null

export function getWidgetRegistry(): Record<string, WidgetDefinition> {
	const { items } = partnerCatalogStore.get()

	if (cachedRegistry?.items !== items) {
		cachedRegistry = {
			items,
			registry: buildWidgetRegistry(WIDGET_DEFINITIONS, items, partnerNodes),
		}
	}

	return cachedRegistry.registry
}

export function resolveWidgetDefinition(
	widget: Pick<StoredWidget, 'id' | 'size'>
): WidgetDefinition {
	return (
		getWidgetRegistry()[widget.id] ?? unavailableDefinition(widget, unavailableNode)
	)
}

export function useWidgetRegistry(): Record<string, WidgetDefinition> {
	return useSyncExternalStore(partnerCatalogStore.subscribe, getWidgetRegistry)
}
