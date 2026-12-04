import { useEffect, useRef } from 'react'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import type { ResolvedLink } from '@/common/utils/resolve-link'
import { Spinner } from '@/components/ui'
import { Icon } from '@/icons'
import type { GiftInboxItem } from '@/services/gifts/gifts.interface'
import { GIFT_BOX } from '../constants'
import { useIsClipped } from '../hooks/use-is-clipped'
import { type RowView, refusalChipText } from '../utils/claim-outcome'
import { instructionLink } from '../utils/instruction-link'
import { grantRewardParts, rewardParts } from '../utils/reward-text'
import { isDailyLimit, rowMeta } from '../utils/row-meta'
import { GiftReward } from './gift-reward'

interface GiftRowProps {
	item: GiftInboxItem
	view: RowView
	busy: boolean
	locked: boolean
	compact: boolean
	permanentPro: boolean
	timeZone: string
	now: Date
	expanded: boolean
	focus: boolean
	onToggle: () => void
	onClaim: () => void
	onLink: (link: ResolvedLink) => void
}

function boxFor(view: RowView): string {
	if (view.kind === 'claimed') return GIFT_BOX.open
	if (view.kind === 'claimable' || view.kind === 'retry') return GIFT_BOX.closed

	return GIFT_BOX.unavailable
}

function MetaLine({
	icon,
	iconTone,
	children,
}: {
	icon: 'clock' | 'alert'
	iconTone: string
	children: string
}) {
	return (
		<span className="inline-flex items-center gap-1.5 font-semibold">
			<Icon name={icon} size={12} className={iconTone} />
			{children}
		</span>
	)
}

function RowMeta(
	props: Pick<GiftRowProps, 'item' | 'view' | 'permanentPro' | 'timeZone' | 'now'>
) {
	const meta = rowMeta(
		props.item,
		props.view,
		props.permanentPro,
		props.timeZone,
		props.now
	)

	if (!meta) return null

	if (meta.kind === 'claimed') return <span>{meta.text}</span>

	if (meta.kind === 'retry') {
		return (
			<MetaLine icon="alert" iconTone="text-warning">
				{meta.text}
			</MetaLine>
		)
	}

	return (
		<MetaLine icon={meta.kind === 'note' ? 'alert' : 'clock'} iconTone="text-fg">
			{meta.text}
		</MetaLine>
	)
}

function RowAction({
	view,
	busy,
	locked,
	title,
	daily,
	onClaim,
}: Pick<GiftRowProps, 'view' | 'busy' | 'locked' | 'onClaim'> & {
	title: string
	daily: boolean
}) {
	const chip =
		'flex h-9 w-26 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-xs font-bold @[480px]:w-full'

	if (view.kind === 'claimed') {
		return (
			<div className={cn(chip, 'bg-success-fill text-fg-strong')}>
				<Icon name="check" size={14} className="text-success" />
				<span>{t('gifts.row.claimedChip')}</span>
			</div>
		)
	}

	if (view.kind === 'refused' || view.kind === 'unavailable') {
		return (
			<div className={cn(chip, 'bg-fill-2 text-fg')}>
				<Icon name={view.reason === 'ENDED' ? 'clock' : 'alert'} size={14} />
				<span>{refusalChipText(view.reason, daily)}</span>
			</div>
		)
	}

	const retry = view.kind === 'retry'

	return (
		<button
			type="button"
			disabled={locked}
			aria-busy={busy}
			aria-label={retry ? undefined : t('gifts.row.claimAria', { title })}
			onClick={onClaim}
			className={cn(
				'flex h-9 w-26 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-ui focus-visible:focus-ring disabled:cursor-default @[480px]:w-full',
				retry
					? 'border border-line bg-fill-2 text-fg-strong hover:bg-fill-3'
					: 'bg-brand text-on-brand hover:bg-brand-hover',
				locked && !busy && 'disabled:opacity-45'
			)}
		>
			{busy ? (
				<>
					<Spinner size="sm" tone="image" aria-hidden="true" />
					<span>{t('gifts.row.pending')}</span>
				</>
			) : (
				<span>{retry ? t('gifts.row.retry') : t('gifts.row.claim')}</span>
			)}
		</button>
	)
}

export function GiftRow(props: GiftRowProps) {
	const { item, view, compact, permanentPro, expanded, focus, onToggle, onLink } = props
	const rowRef = useRef<HTMLElement>(null)
	const titleRef = useRef<HTMLHeadingElement>(null)
	const messageRef = useRef<HTMLParagraphElement>(null)
	const titleClipped = useIsClipped(titleRef, !expanded)
	const messageClipped = useIsClipped(messageRef, !expanded)
	const link = instructionLink(item.instruction)
	const dim = view.kind === 'refused' || view.kind === 'unavailable'
	const showMessage = !compact && item.userMessage !== null
	const showToggle =
		expanded ||
		titleClipped ||
		(showMessage && messageClipped) ||
		item.instruction !== null
	const parts =
		view.kind === 'claimed' && item.grant
			? grantRewardParts(item.grant)
			: rewardParts(item, permanentPro)

	useEffect(() => {
		if (focus) rowRef.current?.scrollIntoView({ block: 'nearest' })
	}, [focus])

	return (
		<article
			ref={rowRef}
			className="flex flex-col gap-2 rounded-2xl border border-line bg-fill px-3 py-2.5 @[480px]:min-h-27 @[480px]:flex-row @[480px]:items-center @[480px]:gap-3.5 @[480px]:px-3.5 @[480px]:py-2"
		>
			<div className="flex items-start flex-1 min-w-0 gap-2.5 @[480px]:items-center @[480px]:gap-3.5">
				<img
					src={boxFor(view)}
					alt=""
					width={76}
					height={76}
					className="object-contain size-14 shrink-0 @[480px]:size-19"
				/>
				<div className="flex flex-col flex-1 min-w-0 gap-0.5">
					<h3
						ref={titleRef}
						className={cn(
							'text-sm font-extrabold leading-control @[480px]:text-base',
							expanded ? 'wrap-break-word' : 'truncate',
							dim ? 'text-fg' : 'text-fg-strong'
						)}
					>
						{item.userTitle}
					</h3>
					{showMessage && (
						<p
							ref={messageRef}
							className={cn(
								'text-xs leading-relaxed whitespace-pre-line text-fg wrap-break-word',
								!expanded && 'line-clamp-2'
							)}
						>
							{item.userMessage}
						</p>
					)}
					{expanded && item.instruction && (
						<div className="flex flex-col items-start gap-0.5 mt-1">
							<p className="text-xs leading-relaxed whitespace-pre-line text-fg wrap-break-word">
								{item.instruction.text}
							</p>
							{link && (
								<button
									type="button"
									onClick={() => onLink(link)}
									className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-sm text-xs font-bold underline text-fg-strong focus-visible:focus-ring"
								>
									{t('gifts.row.goTo')}
									<Icon
										name="chevronLeft"
										size={12}
										className="text-brand"
									/>
								</button>
							)}
						</div>
					)}
					<div className="flex flex-wrap items-center mt-0.5 text-xs gap-x-3 text-fg">
						<RowMeta
							item={item}
							view={view}
							permanentPro={permanentPro}
							timeZone={props.timeZone}
							now={props.now}
						/>
						{showToggle && (
							<button
								type="button"
								aria-expanded={expanded}
								onClick={onToggle}
								className="inline-flex cursor-pointer items-center gap-0.5 rounded-sm text-xs font-bold underline text-fg-strong focus-visible:focus-ring"
							>
								{expanded ? t('gifts.row.less') : t('gifts.row.more')}
								<Icon
									name={expanded ? 'chevronUp' : 'chevronDown'}
									size={12}
									className="text-brand"
								/>
							</button>
						)}
					</div>
				</div>
			</div>
			<div className="hidden w-px self-stretch my-2 bg-line @[480px]:block" />
			<div className="flex items-center justify-between gap-2.5 @[480px]:w-34 @[480px]:shrink-0 @[480px]:flex-col @[480px]:justify-center @[480px]:gap-2">
				<GiftReward parts={parts} dim={dim} />
				<RowAction
					view={view}
					busy={props.busy}
					locked={props.locked}
					title={item.userTitle}
					daily={isDailyLimit(item, view)}
					onClaim={props.onClaim}
				/>
			</div>
		</article>
	)
}
