import { useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { ConfigKey } from '@/common/constants/config-keys'
import { showToast } from '@/common/toast'
import { callEvent } from '@/common/utils/call-event'
import { cn } from '@/common/utils/cn'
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
import { useCustomBrowserTitle } from '../hooks/use-custom-browser-title'
import { CUSTOM_TAB_TITLE_MAX_LENGTH, normalizeCustomTitle } from '../utils/custom-title'

const FAVICON = './icons/icon16.png'

interface CustomTitleCardProps {
	onSaved?: () => void
}

type CardAction = 'buy' | 'save' | 'apply' | 'active'

export function CustomTitleCard({ onSaved }: CustomTitleCardProps) {
	const [value, setValue] = useState('')
	const [dirty, setDirty] = useState(false)
	const [isApplying, setIsApplying] = useState(false)
	const [savedCustom, setSavedCustom] = useState<{ id: string; value: string } | null>(
		null
	)
	const { isAuthenticated, user } = useAuth()
	const {
		current,
		owned,
		active: isCustomActive,
		isLoading: isChecking,
	} = useCustomBrowserTitle()
	const { mutateAsync: purchase, isPending } = usePurchaseCustomBrowserTitle()
	const { mutateAsync: changeBrowserTitle } = useChangeBrowserTitle()

	const effectiveOwned = owned ?? (isAuthenticated ? savedCustom : undefined)
	const ownedValue = effectiveOwned?.value

	useEffect(() => {
		if (dirty) return
		if (ownedValue !== undefined) {
			setValue(ownedValue)
			return
		}
		setValue(current?.isCustom ? current.template : '')
	}, [ownedValue, current, dirty])

	const normalized = normalizeCustomTitle(value, CUSTOM_TAB_TITLE_MAX_LENGTH)
	const coins = user?.coins ?? 0
	const price = CUSTOM_TAB_TITLE_PRICE.toLocaleString('fa-IR')
	const canAfford = coins >= CUSTOM_TAB_TITLE_PRICE
	const busy = isPending || isApplying
	const unchanged = effectiveOwned ? normalized === effectiveOwned.value : false
	const action: CardAction = !effectiveOwned
		? 'buy'
		: unchanged
			? isCustomActive
				? 'active'
				: 'apply'
			: 'save'
	const checkingOwnership = isAuthenticated && isChecking && !effectiveOwned
	const canAct =
		action === 'active'
			? false
			: action === 'apply'
				? isAuthenticated && !busy
				: action === 'save'
					? isAuthenticated && Boolean(normalized) && !busy
					: isAuthenticated && canAfford && Boolean(normalized) && !busy
	const canClick = canAct && !checkingOwnership

	const reason = disabledReason({
		action,
		checkingOwnership,
		isAuthenticated,
		canAfford,
		normalized: Boolean(normalized),
		price,
		coins,
	})

	const save = async () => {
		if (!canClick || action === 'active' || action === 'apply') return

		const updating = Boolean(effectiveOwned)
		const previousId = effectiveOwned?.id
		if (updating) Analytics.event('custom_tab_title_update_started')
		else Analytics.event('custom_tab_title_purchase_started')

		const [error, result] = await safeAwait<
			Error,
			PurchaseCustomBrowserTitleResponse
		>(purchase({ title: normalized, browserTitleId: previousId }))
		if (error) {
			if (updating) Analytics.event('custom_tab_title_update_failed')
			else Analytics.event('custom_tab_title_purchase_failed')
			showToast(
				(translateError(error) as string) ||
					t('setting.appearance.customTitleSaveFailed'),
				'error'
			)
			return
		}

		const saved = result?.browserTitle
		const id = saved?.id ?? previousId
		const template = saved?.value ?? normalized
		if (!id) {
			showToast(t('setting.appearance.customTitleSaveFailed'), 'error')
			return
		}

		setSavedCustom({ id, value: template })
		const alreadyActive =
			isCustomActive &&
			(current?.id === id ||
				(current?.isCustom === true && current.template === template))
		if (!alreadyActive) {
			const [applyError] = await safeAwait(
				changeBrowserTitle({ browserTitleId: id })
			)
			if (applyError) {
				Analytics.event('custom_tab_title_apply_failed')
				setDirty(false)
				setValue(template)
				showToast(t('setting.appearance.customTitleSavedNotApplied'), 'error')
				return
			}
		}

		if (updating) Analytics.event('custom_tab_title_updated')
		else Analytics.event('custom_tab_title_saved')
		callEvent('browser_title_change', {
			id,
			name: saved?.name || t('setting.appearance.customTitleLabel'),
			template,
			sync: true,
			isCustom: true,
		})
		setDirty(false)
		setValue(template)
		showToast(
			updating
				? t('setting.appearance.customTitleUpdated')
				: t('setting.appearance.customTitleSaved'),
			'success'
		)
		onSaved?.()
	}

	const applyOwned = async () => {
		if (!effectiveOwned || !isAuthenticated || busy) return

		setIsApplying(true)
		Analytics.event('browser_title_selected')
		const [error] = await safeAwait(
			changeBrowserTitle({ browserTitleId: effectiveOwned.id })
		)
		setIsApplying(false)
		if (error) {
			showToast(
				(translateError(error) as string) ||
					t('setting.appearance.customTitleApplyFailed'),
				'error'
			)
			return
		}

		callEvent('browser_title_change', {
			id: effectiveOwned.id,
			name: t('setting.appearance.customTitleLabel'),
			template: effectiveOwned.value,
			sync: true,
			isCustom: true,
		})
		setDirty(false)
		setValue(effectiveOwned.value)
		onSaved?.()
	}

	const handleClick = () => {
		if (!canClick) return
		if (action === 'apply') {
			void applyOwned()
			return
		}
		void save()
	}

	const showPrice = !effectiveOwned && !checkingOwnership
	const buttonLabel =
		action === 'active'
			? t('setting.appearance.customTitleActiveButton')
			: action === 'apply'
				? t('setting.appearance.customTitleApply')
				: action === 'save'
					? t('setting.appearance.customTitleSave')
					: t('setting.appearance.customTitleBuy')

	return (
		<>
			<div
				className={cn(
					'group relative flex flex-col min-w-0 overflow-hidden rounded-2xl border bg-surface-2 transition-ui',
					isCustomActive
						? 'border-brand ring-2 ring-brand-fill-2'
						: 'border-surface-3 hover:border-brand-muted hover:shadow-md focus-within:border-brand focus-within:ring-2 focus-within:ring-brand-fill-2'
				)}
			>
				<div
					dir="ltr"
					className="relative flex items-end h-20 gap-1 px-3 pt-4 overflow-hidden bg-fill-2"
				>
					{isCustomActive && (
						<span className="absolute z-10 grid rounded-full top-2 start-2 size-5 place-items-center bg-brand text-on-brand shadow-sm">
							<Icon
								name="check"
								size={12}
								aria-label={t('market.picker.selectedBadge')}
							/>
						</span>
					)}
					<label className="relative flex items-center flex-1 min-w-0 h-8 gap-1.5 px-2.5 rounded-t-lg cursor-text bg-surface shadow-sm">
						<img src={FAVICON} alt="" className="size-3.5 shrink-0" />
						<input
							dir="auto"
							value={value}
							onChange={(e) => {
								setDirty(true)
								setValue(e.target.value)
							}}
							maxLength={CUSTOM_TAB_TITLE_MAX_LENGTH}
							placeholder={t('setting.appearance.customTitlePlaceholder')}
							aria-label={t('setting.appearance.customTitleLabel')}
							onKeyDown={(e) => {
								if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
								e.preventDefault()
								handleClick()
							}}
							className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs font-medium text-fg-strong placeholder:text-fg-faint"
						/>
						<Icon name="pen" size={12} className="shrink-0 text-fg-faint" />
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
							{checkingOwnership ? (
								<span className="truncate">
									{t('setting.appearance.customTitleChecking')}
								</span>
							) : (
								<>
									<span className="truncate">
										{effectiveOwned
											? t('setting.appearance.customTitleOwned')
											: t(
													'setting.appearance.customTitlePriceShort',
													{
														p0: price,
													}
												)}
									</span>
									{showPrice && (
										<img
											src={ConfigKey.WIG_COIN_ICON}
											alt=""
											className="size-3.5 shrink-0"
										/>
									)}
								</>
							)}
						</span>
					</div>
					<Button
						size="xs"
						color="brand"
						disabled={!canClick}
						loading={busy}
						onClick={handleClick}
					>
						{buttonLabel}
					</Button>
				</div>
			</div>

			{reason && (
				<Alert tone={reason.tone} className="col-span-full px-3 py-2 text-2xs">
					{reason.text}
				</Alert>
			)}
		</>
	)
}

function disabledReason({
	action,
	checkingOwnership,
	isAuthenticated,
	canAfford,
	normalized,
	price,
	coins,
}: {
	action: CardAction
	checkingOwnership: boolean
	isAuthenticated: boolean
	canAfford: boolean
	normalized: boolean
	price: string
	coins: number
}): { tone: 'warning' | 'danger' | 'info'; text: string } | null {
	if (action === 'active') return null
	if (checkingOwnership) {
		return { tone: 'info', text: t('setting.appearance.customTitleChecking') }
	}
	if (!isAuthenticated) {
		return {
			tone: 'warning',
			text: t('setting.appearance.customTitleLoginRequired'),
		}
	}
	if (action === 'buy' && !canAfford) {
		return {
			tone: 'danger',
			text: t('setting.appearance.customTitleNotEnough', {
				p0: price,
				p1: coins.toLocaleString('fa-IR'),
			}),
		}
	}
	if (!normalized) {
		return { tone: 'info', text: t('setting.appearance.customTitleWriteTitle') }
	}
	return null
}
