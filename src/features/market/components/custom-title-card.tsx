import { useState } from 'react'
import Analytics from '@/analytics'
import { ConfigKey } from '@/common/constants/config-keys'
import { t } from '@/common/i18n'
import { showToast } from '@/common/toast'
import { callEvent } from '@/common/utils/call-event'
import { translateError } from '@/common/utils/translate-error'
import { Alert, Button } from '@/components/ui'
import { useAuth } from '@/context/auth.context'
import { Icon } from '@/icons'
import { safeAwait } from '@/services/api'
import { useChangeBrowserTitle } from '@/services/extension/update-setting.hook'
import {
	type PurchaseCustomBrowserTitleResponse,
	usePurchaseCustomBrowserTitle,
} from '@/services/market/purchase-custom-browser-title.hook'
import { CUSTOM_TAB_TITLE_PRICE } from '../constants'
import {
	CUSTOM_TAB_TITLE_MAX_LENGTH,
	capCustomTitleInput,
	countCustomTitleChars,
	normalizeCustomTitle,
} from '../utils/custom-title'
import { faNumber } from '../utils/store-item'

const FAVICON = './icons/icon16.png'

interface CustomTitleCardProps {
	onSaved?: () => void
	hideHint?: boolean
}

export function CustomTitleCard({ onSaved, hideHint }: CustomTitleCardProps) {
	const [value, setValue] = useState('')
	const [isApplying, setIsApplying] = useState(false)
	const { isAuthenticated, user } = useAuth()
	const { mutateAsync: purchase, isPending } = usePurchaseCustomBrowserTitle()
	const { mutateAsync: changeBrowserTitle } = useChangeBrowserTitle()

	const normalized = normalizeCustomTitle(value, CUSTOM_TAB_TITLE_MAX_LENGTH)
	const charCount = countCustomTitleChars(value)
	const coins = user?.coins ?? 0
	const price = faNumber(CUSTOM_TAB_TITLE_PRICE)
	const canAfford = coins >= CUSTOM_TAB_TITLE_PRICE
	const busy = isPending || isApplying
	const canBuy = isAuthenticated && canAfford && Boolean(normalized) && !busy

	const blockingAlert = getBlockingAlert({
		isAuthenticated,
		canAfford,
		price,
		coins,
	})

	const buy = async () => {
		if (!canBuy) return

		Analytics.event('custom_tab_title_purchase_started')

		const [error, result] = await safeAwait<
			Error,
			PurchaseCustomBrowserTitleResponse
		>(purchase({ title: normalized }))
		if (error) {
			Analytics.event('custom_tab_title_purchase_failed')
			showToast(
				(translateError(error) as string) ||
					t('setting.appearance.customTitleSaveFailed'),
				'error'
			)
			return
		}

		const saved = result?.browserTitle
		const id = saved?.id
		const template = saved?.value ?? normalized
		if (!id) {
			showToast(t('setting.appearance.customTitleSaveFailed'), 'error')
			return
		}

		setIsApplying(true)
		const [applyError] = await safeAwait(changeBrowserTitle({ browserTitleId: id }))
		setIsApplying(false)

		setValue('')
		if (applyError) {
			Analytics.event('custom_tab_title_apply_failed')
			showToast(t('setting.appearance.customTitleSavedNotApplied'), 'error')
			onSaved?.()
			return
		}

		Analytics.event('custom_tab_title_saved')
		callEvent('browser_title_change', {
			id,
			name: saved?.name || template,
			template,
			sync: true,
			isCustom: true,
		})
		showToast(t('setting.appearance.customTitleSaved'), 'success')
		onSaved?.()
	}

	return (
		<div className="flex flex-col gap-2 col-span-full">
			<div className="group relative flex flex-col min-w-0 overflow-hidden rounded-2xl border border-surface-3 bg-surface-2 transition-ui hover:border-brand-muted hover:shadow-md focus-within:border-brand focus-within:ring-2 focus-within:ring-brand-fill-2">
				<div
					dir="ltr"
					className="relative flex items-end h-20 gap-1 px-3 pt-4 overflow-hidden bg-fill-2"
				>
					<label className="relative flex items-center flex-1 min-w-0 h-8 gap-1.5 px-2.5 rounded-t-lg cursor-text bg-surface shadow-sm">
						<img src={FAVICON} alt="" className="size-3.5 shrink-0" />
						<input
							dir="auto"
							value={value}
							onChange={(e) => {
								setValue(
									capCustomTitleInput(
										e.target.value,
										CUSTOM_TAB_TITLE_MAX_LENGTH
									)
								)
							}}
							placeholder={t('setting.appearance.customTitlePlaceholder')}
							aria-label={t('setting.appearance.customTitleLabel')}
							onKeyDown={(e) => {
								if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
								e.preventDefault()
								void buy()
							}}
							className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs font-medium text-fg-strong placeholder:text-fg-faint"
						/>
						<span className="shrink-0 text-2xs text-fg-faint tabular-nums">
							{t('setting.appearance.customTitleCounter', {
								p0: faNumber(charCount),
								p1: faNumber(CUSTOM_TAB_TITLE_MAX_LENGTH),
							})}
						</span>
					</label>
					<span className="grid items-center w-6 h-8 shrink-0 place-items-center text-fg-faint">
						<Icon name="plus" size={14} />
					</span>
				</div>

				<div className="flex items-center justify-between flex-1 min-w-0 gap-2 px-3 py-2.5">
					<div className="flex flex-col min-w-0">
						<span className="text-xs font-semibold truncate text-fg-strong">
							{t('setting.appearance.customTitleLabel')}
						</span>
						<span className="flex items-center gap-1 min-w-0 text-2xs text-fg-faint">
							<span className="truncate">
								{t('setting.appearance.customTitlePriceShort', {
									p0: price,
								})}
							</span>
							<img
								src={ConfigKey.WIG_COIN_ICON}
								alt=""
								className="size-3.5 shrink-0"
							/>
						</span>
					</div>
					<Button
						size="xs"
						color="brand"
						disabled={!canBuy}
						loading={busy}
						onClick={() => void buy()}
					>
						{t('setting.appearance.customTitleBuy')}
					</Button>
				</div>
			</div>

			{!hideHint && (
				<p className="m-0 text-2xs leading-relaxed text-fg-faint">
					{t('setting.appearance.customTitleHint', { p0: price })}
				</p>
			)}

			{blockingAlert ? (
				<Alert tone={blockingAlert.tone} className="px-3 py-2 text-2xs">
					{blockingAlert.text}
				</Alert>
			) : (
				!normalized && (
					<p className="m-0 text-2xs text-fg-muted">
						{t('setting.appearance.customTitleWriteTitle')}
					</p>
				)
			)}
		</div>
	)
}

function getBlockingAlert({
	isAuthenticated,
	canAfford,
	price,
	coins,
}: {
	isAuthenticated: boolean
	canAfford: boolean
	price: string
	coins: number
}): { tone: 'warning' | 'danger'; text: string } | null {
	if (!isAuthenticated) {
		return {
			tone: 'warning',
			text: t('setting.appearance.customTitleLoginRequired'),
		}
	}
	if (!canAfford) {
		return {
			tone: 'danger',
			text: t('setting.appearance.customTitleNotEnough', {
				p0: price,
				p1: faNumber(coins),
			}),
		}
	}
	return null
}
