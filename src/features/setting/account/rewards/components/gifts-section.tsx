import { useState } from 'react'
import { ConfigKey } from '@/common/constants/config-keys'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { Button } from '@/components/ui'
import {
	type EarlierRow,
	formatCount,
	GIFT_BOX,
	type SectionCard,
	useGiftsSection,
} from '@/features/gifts/gifts'
import { Icon } from '@/icons'

function SectionHeader({ action }: { action?: React.ReactNode }) {
	return (
		<div className="flex items-center gap-3 min-h-8">
			<h3 className="text-sm font-bold text-fg-strong">
				{t('gifts.section.title')}
			</h3>
			<span className="flex-1" />
			{action}
		</div>
	)
}

function CardTile({
	card,
	busy,
	locked,
	onOpen,
	onClaim,
}: {
	card: SectionCard
	busy: boolean
	locked: boolean
	onOpen: () => void
	onClaim: () => void
}) {
	const refused = card.state === 'refused'

	return (
		<article
			className={cn(
				'relative flex min-h-42 flex-col gap-2.5 rounded-2xl border border-surface-3 bg-surface-2 p-4 shadow-sm',
				refused && 'opacity-60'
			)}
		>
			<button
				type="button"
				aria-label={t('gifts.section.open', { title: card.title })}
				onClick={onOpen}
				className="flex items-center min-w-0 gap-3 cursor-pointer text-start rounded-lg focus-visible:focus-ring"
			>
				<img
					src={card.boxSrc}
					alt={t('gifts.card.imageAlt')}
					width={48}
					height={48}
					className="object-contain size-12 shrink-0"
				/>
				<span className="flex flex-col min-w-0 gap-0.5">
					{card.sourceLabel && (
						<span className="text-2xs text-fg">{card.sourceLabel}</span>
					)}
					<span className="text-sm font-bold leading-control text-fg-strong">
						{card.title}
					</span>
				</span>
			</button>
			<div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-fg-strong">
				{card.coinsText && (
					<span className="inline-flex items-center gap-1.5">
						<img
							src={ConfigKey.WIG_COIN_ICON}
							alt=""
							className="size-5 object-contain"
						/>
						{card.coinsText}
					</span>
				)}
				{card.coinsText && card.proText && (
					<span className="font-medium text-fg">{t('gifts.reward.and')}</span>
				)}
				{card.proText && (
					<span className="inline-flex items-center gap-1.5">
						<Icon name="diamond" size={16} className="text-brand" />
						{card.proText}
					</span>
				)}
			</div>
			<div className="flex items-center justify-between gap-2 mt-auto">
				{card.state === 'claimable' ? (
					<span className="inline-flex items-center gap-1.5 text-xs text-fg">
						<Icon name="clock" size={14} />
						{card.dateText}
					</span>
				) : (
					<span
						className={cn(
							'inline-flex items-center gap-1.5 text-xs font-semibold',
							'text-fg'
						)}
					>
						<Icon
							name="alert"
							size={14}
							className={refused ? undefined : 'text-warning'}
						/>
						{card.note}
					</span>
				)}
				{!refused && (
					<Button
						color="brand"
						variant={card.state === 'retry' ? 'outline' : 'solid'}
						className="h-9 px-5 text-sm min-w-21"
						disabled={locked}
						loading={busy}
						loadingText={t('gifts.row.pending')}
						aria-label={t('gifts.row.claimAria', { title: card.title })}
						onClick={onClaim}
					>
						{card.state === 'retry'
							? t('gifts.row.retry')
							: t('gifts.row.claim')}
					</Button>
				)}
			</div>
		</article>
	)
}

function EarlierList({ rows }: { rows: EarlierRow[] }) {
	const [open, setOpen] = useState(false)

	return (
		<div className="flex flex-col gap-1.5">
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setOpen((current) => !current)}
				className="flex items-center w-full gap-2 px-3.5 cursor-pointer h-10 rounded-xl bg-fill text-start focus-visible:focus-ring"
			>
				<img
					src={GIFT_BOX.unavailable}
					alt={t('gifts.section.earlierImageAlt')}
					width={20}
					height={20}
					className="object-contain size-5 shrink-0"
				/>
				<span className="text-xs font-semibold text-fg">
					{t('gifts.section.earlier', { count: formatCount(rows.length) })}
				</span>
				<span className="flex-1" />
				<Icon
					name={open ? 'chevronDown' : 'chevronLeft'}
					size={16}
					className="text-fg"
				/>
			</button>
			{open && (
				<div className="flex flex-col gap-1">
					{rows.map((row) => (
						<div
							key={row.programId}
							className={cn(
								'flex h-10 items-center gap-2.5 rounded-xl px-3',
								row.justClaimed ? 'bg-success-fill' : 'bg-fill'
							)}
						>
							<img
								src={row.boxSrc}
								alt={
									row.box === 'open'
										? t('gifts.section.earlierOpenImageAlt')
										: t('gifts.section.earlierImageAlt')
								}
								width={24}
								height={24}
								className="object-contain size-6 shrink-0"
							/>
							<span className="min-w-0 text-xs font-semibold truncate text-fg">
								{row.title}
							</span>
							<span className="flex-1" />
							<span className="inline-flex items-center gap-1.5 text-2xs text-fg whitespace-nowrap">
								{row.justClaimed && (
									<Icon
										name="check"
										size={14}
										className="text-success"
									/>
								)}
								{row.detail}
							</span>
						</div>
					))}
				</div>
			)}
		</div>
	)
}

export function GiftsSection() {
	const section = useGiftsSection()
	const { model } = section

	if (section.status === 'hidden') return null

	if (section.status === 'loading') {
		return (
			<section
				aria-label={t('gifts.section.title')}
				className="flex flex-col gap-3"
			>
				<SectionHeader />
				<div
					role="status"
					aria-label={t('ui.common.loading')}
					className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4"
				>
					{[0, 1].map((index) => (
						<div
							key={index}
							className="h-42 animate-pulse rounded-2xl border border-surface-3 bg-surface-2"
						/>
					))}
				</div>
			</section>
		)
	}

	if (section.status === 'error') {
		return (
			<section
				aria-label={t('gifts.section.title')}
				className="flex flex-col gap-3"
			>
				<SectionHeader />
				<div className="flex flex-col items-center gap-1 py-4 text-center">
					<Icon name="alert" size={24} className="text-warning" />
					<p className="text-sm font-bold text-fg-strong">
						{t('gifts.list.errorTitle')}
					</p>
					<p className="text-xs text-fg">{t('gifts.list.errorHint')}</p>
					<Button
						color="brand"
						size="sm"
						className="mt-2"
						onClick={section.retry}
					>
						{t('gifts.row.retry')}
					</Button>
				</div>
			</section>
		)
	}

	return (
		<section aria-label={t('gifts.section.title')} className="flex flex-col gap-3">
			<SectionHeader
				action={
					model.claimableCount >= 2 && (
						<Button
							size="sm"
							className="px-3.5"
							disabled={section.busy}
							loading={section.batchPending}
							loadingText={t('gifts.row.pending')}
							onClick={section.claimAll}
						>
							{t('gifts.claimAll.button', {
								count: formatCount(model.claimableCount),
							})}
						</Button>
					)
				}
			/>
			{model.cards.length > 0 && (
				<div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
					{model.cards.map((card) => (
						<CardTile
							key={card.programId}
							card={card}
							busy={section.pendingId === card.programId}
							locked={section.busy}
							onOpen={() => section.open(card.programId)}
							onClaim={() => section.claim(card.programId)}
						/>
					))}
				</div>
			)}
			{model.earlier.length > 0 && <EarlierList rows={model.earlier} />}
		</section>
	)
}
