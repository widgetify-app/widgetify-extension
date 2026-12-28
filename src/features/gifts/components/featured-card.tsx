import { useState } from 'react'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { Button, buttonVariants, ProgressRing } from '@/components/ui'
import { Icon } from '@/icons'
import type { FeaturedBrand } from '@/services/gifts/gifts.interface'
import { useCloseCountdown } from '../hooks/use-close-countdown'
import {
	closeRingValue,
	closeWaitSeconds,
	type FeaturedGiftLine,
	needsDarkText,
} from '../utils/featured-rule'
import { formatCount } from '../utils/reward-text'

interface FeaturedCardProps {
	brand: FeaturedBrand
	pictureHeight: number
	line: FeaturedGiftLine
	coins: number
	balance?: number
	seenBefore: boolean
	onClaim: () => void
	onVisit: () => void
	onClose: () => void
}

const OVERLAY = 'absolute end-2 grid size-8 place-items-center rounded-full'
const RING = 'absolute inset-0 [--thickness:3px]'

function CloseButton({
	left,
	onClose,
	floating,
}: {
	left: number
	onClose: () => void
	floating: boolean
}) {
	const place = floating ? cn(OVERLAY, 'top-2') : 'grid size-8 place-items-center'
	const surface = 'shrink-0 rounded-full bg-glass-modal text-fg shadow-sm'

	if (left > 0) {
		return (
			<div
				role="img"
				aria-label={t('gifts.featured.closeWait')}
				className={cn(place, surface, 'text-xs font-bold')}
			>
				<span className="relative grid size-8 place-items-center">
					<ProgressRing
						value={100}
						size="2rem"
						aria-hidden="true"
						className={cn(RING, 'text-brand-fill-2')}
					/>
					<ProgressRing
						value={closeRingValue(left)}
						size="2rem"
						aria-hidden="true"
						className={cn(RING, 'text-brand')}
					/>
					{formatCount(left)}
				</span>
			</div>
		)
	}

	return (
		<button
			type="button"
			aria-label={t('ui.common.close')}
			onClick={onClose}
			className={cn(
				place,
				surface,
				'cursor-pointer transition-ui hover:text-fg-strong focus-visible:focus-ring'
			)}
		>
			<Icon name="close" size={14} aria-hidden="true" />
		</button>
	)
}

function Media({
	brand,
	src,
	onFail,
}: {
	brand: FeaturedBrand
	src: string
	onFail: () => void
}) {
	const [muted, setMuted] = useState(true)
	const alt = t('gifts.featured.mediaAlt', { name: brand.name })

	if (brand.bannerType !== 'VIDEO') {
		return (
			<img
				src={src}
				alt={alt}
				onError={onFail}
				className="object-cover size-full"
			/>
		)
	}

	return (
		<>
			<video
				src={src}
				onError={onFail}
				aria-label={alt}
				autoPlay
				loop
				muted={muted}
				playsInline
				className="object-cover size-full"
			/>
			<button
				type="button"
				aria-label={t('gifts.featured.sound')}
				aria-pressed={!muted}
				onClick={() => setMuted((current) => !current)}
				className={cn(
					OVERLAY,
					'bottom-2 cursor-pointer bg-scrim text-image-fg focus-visible:focus-ring'
				)}
			>
				<Icon
					name={muted ? 'volumeOff' : 'volumeOn'}
					size={16}
					aria-hidden="true"
				/>
			</button>
		</>
	)
}

function giftText(line: FeaturedGiftLine, coins: number, balance?: number): string {
	const count = formatCount(coins)

	if (line === 'later') return t('gifts.featured.later')
	if (line === 'full') return t('gifts.featured.full')
	if (line === 'claimed') return t('gifts.featured.claimed')
	if (line !== 'added') return t('gifts.featured.offer', { count })

	return balance === undefined
		? t('gifts.featured.added', { count })
		: t('gifts.featured.addedBalance', { count, balance: formatCount(balance) })
}

function GiftRow({
	line,
	coins,
	balance,
	onClaim,
}: Pick<FeaturedCardProps, 'line' | 'coins' | 'balance' | 'onClaim'>) {
	if (line === 'none') return null

	const claimable = line === 'offer' || line === 'pending' || line === 'later'

	return (
		<div className="flex items-center min-h-8 gap-2 px-1 pt-2.5 pb-0.5 border-t border-line">
			{(line === 'added' || line === 'claimed') && (
				<Icon
					name="check"
					size={line === 'claimed' ? 16 : 14}
					className="text-success"
					aria-hidden="true"
				/>
			)}
			<span
				aria-live="polite"
				className={cn(
					'flex-1 text-xs',
					line === 'claimed'
						? 'font-medium text-fg-muted'
						: 'font-semibold text-fg'
				)}
			>
				{giftText(line, coins, balance)}
			</span>
			{claimable && (
				<Button
					size="sm"
					variant="soft"
					color="brand"
					className="bg-brand-fill"
					loading={line === 'pending'}
					disabled={line === 'pending'}
					onClick={onClaim}
				>
					{line === 'later' ? t('gifts.row.retry') : t('gifts.featured.claim')}
				</Button>
			)}
		</div>
	)
}

export function FeaturedCard({
	brand,
	pictureHeight,
	line,
	coins,
	balance,
	seenBefore,
	onClaim,
	onVisit,
	onClose,
}: FeaturedCardProps) {
	const color = brand.buttonColor
	const left = useCloseCountdown(closeWaitSeconds(seenBefore))
	const [failed, setFailed] = useState(false)
	const banner = pictureHeight > 0 && !failed ? brand.bannerUrl : null

	return (
		<div
			role="status"
			className="flex flex-col gap-3 p-3 border shadow-xl rounded-widget border-line bg-glass-modal"
		>
			{banner && (
				<div
					className="relative overflow-hidden rounded-2xl bg-fill"
					style={{ height: pictureHeight }}
				>
					<Media brand={brand} src={banner} onFail={() => setFailed(true)} />
					<CloseButton left={left} onClose={onClose} floating />
				</div>
			)}
			<div className="flex items-center gap-2 px-1">
				<img
					src={brand.iconUrl}
					alt=""
					width={32}
					height={32}
					className="object-cover rounded-full size-8 shrink-0"
				/>
				<span className="flex-1 min-w-0 text-xs font-semibold truncate text-fg-strong">
					{brand.name}
				</span>
				<span className="px-2 font-semibold rounded-full shrink-0 bg-fill-2 text-2xs text-fg">
					{t('gifts.featured.chip')}
				</span>
				{!banner && (
					<CloseButton left={left} onClose={onClose} floating={false} />
				)}
			</div>
			<p className="px-1 text-sm font-bold leading-loose break-words line-clamp-3 text-fg-strong">
				{brand.line}
			</p>
			<a
				href={brand.link}
				target="_blank"
				rel="noopener noreferrer"
				onClick={onVisit}
				className={cn(
					buttonVariants({ color: 'brand', fullWidth: true }),
					color &&
						(needsDarkText(color) ? 'text-scrim-strong' : 'text-image-fg')
				)}
				style={color ? { backgroundColor: color } : undefined}
			>
				<span className="truncate">
					{brand.buttonText ?? t('gifts.featured.visit')}
				</span>
				<Icon name="externalLink" size={14} aria-hidden="true" />
			</a>
			<GiftRow line={line} coins={coins} balance={balance} onClaim={onClaim} />
		</div>
	)
}
