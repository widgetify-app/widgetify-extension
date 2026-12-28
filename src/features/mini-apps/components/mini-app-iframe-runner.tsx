import { useEffect, useRef } from 'react'
import { t } from '@/common/i18n'
import { useAppearanceSetting } from '@/context/appearance.context'
import { useTheme } from '@/context/theme.context'
import { buildMiniAppUrl } from '../utils/mini-app-url'

interface Prop {
	launchUrl: string
	ref: any
	appName: string
	isAppReady: boolean
	allowPermission: string[]
	sandboxPermission: string[]
	onInvalidUrl?: () => void
}
export function MiniAppIframe({
	appName,
	launchUrl,
	ref,
	isAppReady,
	allowPermission,
	sandboxPermission,
	onInvalidUrl,
}: Prop) {
	const { fontFamily } = useAppearanceSetting()
	const { theme } = useTheme()
	const url = buildMiniAppUrl({ launchUrl, theme, fontFamily })
	const onInvalidUrlRef = useRef(onInvalidUrl)
	onInvalidUrlRef.current = onInvalidUrl

	useEffect(() => {
		if (!url) onInvalidUrlRef.current?.()
	}, [url])

	if (!url) return null

	return (
		<iframe
			key={url}
			ref={ref}
			src={url}
			className={`w-full h-full border-none transition-opacity duration-300 ${isAppReady ? 'opacity-100' : 'opacity-0'}`}
			title={appName ?? t('miniApps.iframe.fallbackName')}
			allow={allowPermission.join('; ')}
			sandbox={sandboxPermission.join(' ')}
		/>
	)
}
