import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { callEvent } from '@/common/utils/call-event'
import { NavIconButton } from './nav-icon-button'

export function MarketNavButton() {
	return (
		<NavIconButton
			icon="shoppingBag"
			label={t('navbar.market.title')}
			onClick={() => {
				Analytics.event('navbar_market_clicked')
				callEvent('openMarketModal')
			}}
		/>
	)
}
