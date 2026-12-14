import type React from 'react'
import { Suspense, useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { lazyView, preloadWhenIdle } from '@/common/utils/lazy-view'
import { callEvent, listenEvent } from '@/common/utils/call-event'
import { Modal, Spinner } from '@/components/ui'
import { WidgetTabKeys } from '../types'
import { t, type MessageKey } from '@/common/i18n'

const PetSettings = lazyView(() =>
	import('@/features/widgets/pet/pet-setting').then((module) => module.PetSettings)
)
const RssFeedSetting = lazyView(() =>
	import('@/features/widgets/news/news-setting').then((module) => module.RssFeedSetting)
)
const WeatherSetting = lazyView(() =>
	import('@/features/widgets/weather/weather-setting').then(
		(module) => module.WeatherSetting
	)
)
const WigiArzSetting = lazyView(() =>
	import('@/features/widgets/wigi-arz/wigi-arz-setting').then(
		(module) => module.WigiArzSetting
	)
)
const ComboSetting = lazyView(() =>
	import('@/features/widgets/combo-widget/combo-widget-setting').then(
		(module) => module.ComboSetting
	)
)
const DotCalendarSetting = lazyView(() =>
	import('@/features/widgets/dot-calendar/dot-calendar-setting').then(
		(module) => module.DotCalendarSetting
	)
)
const CalendarSetting = lazyView(() =>
	import('@/features/widgets/calendar/calendar-setting').then(
		(module) => module.CalendarSetting
	)
)

interface WidgetSettingModalConfig {
	titleKey: MessageKey
	size: 'sm' | 'md' | 'lg' | 'xl'
	className?: string
	Component: React.ComponentType & { preload: () => Promise<unknown> }
}

const WIDGET_SETTING_MODALS: Record<string, WidgetSettingModalConfig> = {
	[WidgetTabKeys.Pet]: {
		titleKey: 'widgets.settings.pet.title',
		size: 'lg',
		className: 'max-w-2xl',
		Component: PetSettings,
	},
	[WidgetTabKeys.weather_settings]: {
		titleKey: 'widgets.settings.weather.title',
		size: 'lg',
		Component: WeatherSetting,
	},
	[WidgetTabKeys.wigiArz]: {
		titleKey: 'widgets.settings.wigiArz.title',
		size: 'lg',
		Component: WigiArzSetting,
	},
	[WidgetTabKeys.news_settings]: {
		titleKey: 'widgets.settings.news.title',
		size: 'md',
		Component: RssFeedSetting,
	},
	[WidgetTabKeys.combo_settings]: {
		titleKey: 'widgets.settings.combo.title',
		size: 'lg',
		Component: ComboSetting,
	},
	[WidgetTabKeys.dot_calendar_settings]: {
		titleKey: 'widgets.settings.dotCalendar.title',
		size: 'md',
		Component: DotCalendarSetting,
	},
	[WidgetTabKeys.calendar_settings]: {
		titleKey: 'widgets.settings.calendar.title',
		size: 'md',
		Component: CalendarSetting,
	},
}

interface WidgetSettingsRequest {
	tab: WidgetTabKeys | null
	instanceId?: string
	size?: { w: number; h: number }
}

export function WidgetSettings() {
	const [request, setRequest] = useState<WidgetSettingsRequest | null>(null)
	const [isOpen, setIsOpen] = useState(false)

	useEffect(
		() =>
			preloadWhenIdle(
				Object.values(WIDGET_SETTING_MODALS).map((config) => config.Component)
			),
		[]
	)

	useEffect(
		() =>
			listenEvent('openWidgetsSettings', (data) => {
				if (!data.tab || data.tab === WidgetTabKeys.widget_management) {
					callEvent('openAddCustomWidgetModal')
				} else {
					setRequest(data)
					setIsOpen(true)
					Analytics.event('widget_settings_opened')
				}
			}),
		[]
	)

	const activeSettingConfig = request?.tab ? WIDGET_SETTING_MODALS[request.tab] : null

	return (
		<Modal
			isOpen={isOpen && !!activeSettingConfig}
			onClose={() => setIsOpen(false)}
			title={activeSettingConfig ? t(activeSettingConfig.titleKey) : undefined}
			size={activeSettingConfig?.size}
			className={activeSettingConfig?.className}
			closeOnBackdropClick
			closeLabel={t('ui.common.close')}
		>
			<Suspense
				fallback={
					<div className="flex justify-center py-16">
						<Spinner size="lg" />
					</div>
				}
			>
				{activeSettingConfig && (
					<activeSettingConfig.Component
						key={`${request?.tab}-${request?.instanceId}`}
						{...({
							instanceId: request?.instanceId,
							size: request?.size,
						} as any)}
					/>
				)}
			</Suspense>
		</Modal>
	)
}
