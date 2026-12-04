import { useIsFetching } from '@tanstack/react-query'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Analytics from '@/analytics'
import { type MessageKey, t } from '@/common/i18n'
import { openResolvedLink } from '@/common/utils/open-link'
import type { ResolvedLink } from '@/common/utils/resolve-link'
import { nowMs } from '@/common/utils/trusted-time'
import { Modal, Spinner } from '@/components/ui'
import { useAuth } from '@/context/auth.context'
import { useGeneralSetting } from '@/context/general-setting.context'
import { useGetGifts } from '@/services/gifts/gifts.hook'
import type { GiftClaimStatus, GiftInboxItem } from '@/services/gifts/gifts.interface'
import { userKeys } from '@/services/user/user.keys'
import { GIFT_BOX } from '../constants'
import { useGiftClaims } from '../hooks/use-gift-claims'
import {
	claimedRewardParts,
	type ClaimAllSummary,
	rowViewOf,
	summarizeClaimAll,
} from '../utils/claim-outcome'
import {
	focusTab,
	type GiftTab,
	groupGifts,
	rowsForTab,
	withSnapshots,
} from '../utils/gift-tabs'
import { inboxPhase } from '../utils/inbox-phase'
import { type PanelState, panelCopy } from '../utils/panel-copy'
import { formatCount, type RewardParts } from '../utils/reward-text'
import { GiftListEmpty, GiftListError, GiftListSkeleton } from './gift-list-states'
import { GiftPanel } from './gift-panel'
import { GiftRow } from './gift-row'
import { GiftTabList } from './gift-tab-list'

type PanelResult =
	| { kind: 'claimed'; reward: RewardParts }
	| { kind: 'already' }
	| { kind: 'claimAll'; summary: ClaimAllSummary }

interface GiftModalProps {
	isOpen: boolean
	onClose: () => void
	focusProgramId: string | undefined
}

const EMPTY_COPY: Record<GiftTab, { art: string; title: MessageKey; hint: MessageKey }> =
	{
		available: {
			art: GIFT_BOX.open,
			title: 'gifts.list.emptyAvailableTitle',
			hint: 'gifts.list.emptyAvailableHint',
		},
		claimed: {
			art: GIFT_BOX.closed,
			title: 'gifts.list.emptyClaimedTitle',
			hint: 'gifts.list.emptyClaimedHint',
		},
		unavailable: {
			art: GIFT_BOX.unavailable,
			title: 'gifts.list.emptyUnavailableTitle',
			hint: 'gifts.list.emptyUnavailableHint',
		},
	}

function GiftModalBody({
	onClose,
	focusProgramId,
}: Pick<GiftModalProps, 'onClose' | 'focusProgramId'>) {
	const idPrefix = useId()
	const { user } = useAuth()
	const { selected_timezone: timezone } = useGeneralSetting()
	const { data, isError, refetch } = useGetGifts({ enabled: true })
	const profileFetching = useIsFetching({ queryKey: userKeys.profile }) > 0
	const claims = useGiftClaims('modal')
	const items = useMemo(() => data?.items ?? [], [data])
	const groups = groupGifts(items)
	const permanentPro = user?.isVip === true && !user.vipExpiresAt
	const phase = inboxPhase(data !== undefined, isError)

	const [tab, setTab] = useState<GiftTab>(
		() => focusTab(items, focusProgramId) ?? 'available'
	)
	const focusHandled = useRef(false)
	const [snapshots, setSnapshots] = useState<Record<string, GiftInboxItem>>({})
	const [frozen, setFrozen] = useState<string[] | null>(null)
	const [outcomes, setOutcomes] = useState<Record<string, GiftClaimStatus>>({})
	const [panelResult, setPanelResult] = useState<PanelResult | null>(null)
	const [claimAllDone, setClaimAllDone] = useState(false)
	const [expanded, setExpanded] = useState<Set<string>>(
		() => new Set(focusProgramId ? [focusProgramId] : [])
	)

	const currentIds = groups[tab].map((item) => item.programId)

	useEffect(() => {
		if (!data) return

		if (!focusHandled.current) {
			focusHandled.current = true

			const target = focusTab(data.items, focusProgramId)

			if (target && target !== tab) {
				setTab(target)
				setFrozen(null)

				return
			}
		}

		if (frozen === null) setFrozen(currentIds)
	}, [data, frozen, currentIds, focusProgramId, tab])

	const allItems = withSnapshots(items, snapshots)
	const rows = rowsForTab(tab, allItems, frozen, new Set(Object.keys(outcomes)))

	const remember = (ids: string[]) =>
		setSnapshots((current) => ({
			...current,
			...Object.fromEntries(
				items
					.filter((item) => ids.includes(item.programId))
					.map((item) => [item.programId, item])
			),
		}))
	const counts = {
		available: groups.available.length,
		claimed: groups.claimed.length,
		unavailable: groups.unavailable.length,
	}

	const changeTab = (next: GiftTab) => {
		if (next === tab) return

		setTab(next)
		setFrozen(null)
		setOutcomes({})
		setSnapshots({})
		setPanelResult(null)
		setClaimAllDone(false)
	}

	const toggle = (programId: string) =>
		setExpanded((current) => {
			const next = new Set(current)

			if (!next.delete(programId)) next.add(programId)

			return next
		})

	const claimOne = async (programId: string) => {
		remember([programId])

		const result = await claims.claim(programId)

		if (!result) return

		setOutcomes((current) => ({ ...current, [programId]: result.status }))

		if (result.status === 'CLAIMED') {
			setPanelResult({
				kind: 'claimed',
				reward: claimedRewardParts(result, allItems, permanentPro),
			})
		} else if (result.status === 'ALREADY_CLAIMED') {
			setPanelResult({ kind: 'already' })
		}
	}

	const claimEvery = async () => {
		const ids = groups.available.map((item) => item.programId)

		remember(ids)

		const results = await claims.claimAll(ids)

		if (!results) return

		setOutcomes((current) => ({
			...current,
			...Object.fromEntries(
				results.map((entry) => [entry.programId, entry.status])
			),
		}))
		setPanelResult({ kind: 'claimAll', summary: summarizeClaimAll(results) })
		setClaimAllDone(true)
	}

	const followLink = (link: ResolvedLink) => {
		Analytics.event('gifts_link_opened')
		onClose()
		openResolvedLink(link)
	}

	const panelState: PanelState =
		panelResult?.kind === 'claimed'
			? {
					kind: 'claimed',
					reward: panelResult.reward,
					balance: profileFetching ? undefined : user?.coins,
				}
			: panelResult?.kind === 'already'
				? { kind: 'already' }
				: panelResult?.kind === 'claimAll'
					? { kind: 'claimAll', summary: panelResult.summary }
					: { kind: 'idle', available: counts.available }

	const copy = panelCopy(panelState)
	const now = new Date(nowMs())
	const showBottom =
		tab === 'available' &&
		data !== undefined &&
		(claimAllDone || counts.available >= 2)
	const empty = EMPTY_COPY[tab]

	return (
		<div className="relative flex max-h-[calc(100dvh-1rem)] flex-col  text-start text-fg-strong md:max-h-[calc(100dvh-2rem)] min-[1056px]:h-155 min-[1056px]:flex-row">
			<div className="flex flex-col flex-1 min-w-0 min-h-0 px-3.5 pb-3.5 min-[1056px]:px-7 min-[1056px]:pb-6 min-[1056px]:pt-6.5">
				<div className="hidden min-[1056px]:block">
					<h2 className="text-2xl font-black leading-tight">
						{t('gifts.modal.title')}
					</h2>
					<p className="mt-0.5 text-sm text-fg">{t('gifts.modal.subtitle')}</p>
				</div>
				<GiftTabList
					tab={tab}
					counts={counts}
					idPrefix={idPrefix}
					onChange={changeTab}
				/>
				<div
					role="tabpanel"
					id={`${idPrefix}-panel`}
					aria-labelledby={`${idPrefix}-tab-${tab}`}
					className="@container -me-3 mt-3 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pe-1 [scrollbar-gutter:stable] min-[1056px]:mt-4 min-[1056px]:gap-3"
				>
					{phase === 'loading' ? (
						<GiftListSkeleton />
					) : phase === 'failed' ? (
						<GiftListError onRetry={() => refetch()} />
					) : rows.length === 0 ? (
						<GiftListEmpty
							src={empty.art}
							title={t(empty.title)}
							hint={t(empty.hint)}
						/>
					) : (
						rows.map((item) => {
							const outcome = outcomes[item.programId]
							const view = rowViewOf(item, outcome)

							return (
								<GiftRow
									key={item.programId}
									item={item}
									view={view}
									busy={claims.pendingId === item.programId}
									locked={claims.busy}
									compact={tab === 'claimed'}
									permanentPro={permanentPro}
									timeZone={timezone.value}
									now={now}
									expanded={expanded.has(item.programId)}
									focus={focusProgramId === item.programId}
									onToggle={() => toggle(item.programId)}
									onClaim={() => claimOne(item.programId)}
									onLink={followLink}
								/>
							)
						})
					)}
				</div>
				{showBottom && (
					<button
						type="button"
						disabled={claims.busy}
						onClick={claimAllDone ? onClose : claimEvery}
						className="flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand hover:bg-brand-hover text-base font-extrabold text-on-brand transition-ui mt-3 focus-visible:focus-ring disabled:cursor-default disabled:opacity-45 min-[1056px]:mt-4 min-[1056px]:h-13.5 min-[1056px]:text-lg"
					>
						{claims.batchPending && (
							<Spinner size="md" tone="image" aria-hidden="true" />
						)}
						<span>
							{claimAllDone
								? t('gifts.claimAll.done')
								: t('gifts.claimAll.button', {
										count: formatCount(counts.available),
									})}
						</span>
					</button>
				)}
			</div>
			<GiftPanel title={copy.title} lines={copy.lines} onClose={onClose} />
			<div className="absolute inset-0 border-line pointer-events-none rounded-widget border-[1.5px]" />
		</div>
	)
}

export function GiftModal({ isOpen, onClose, focusProgramId }: GiftModalProps) {
	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			size="2xl"
			bare
			label={t('gifts.modal.title')}
			className="max-w-140 min-[1056px]:max-w-5xl"
		>
			<GiftModalBody onClose={onClose} focusProgramId={focusProgramId} />
		</Modal>
	)
}
