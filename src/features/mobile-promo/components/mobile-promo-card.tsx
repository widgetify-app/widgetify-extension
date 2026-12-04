import Analytics from '@/analytics'
import phonesArt from '@/assets/images/mobile-promo/phones.webp'
import { t } from '@/common/i18n'
import { Icon } from '@/icons'
import { MOBILE_PROMO_URL } from '../utils/mobile-promo-url'
import { QrCode } from './qr-code'

interface MobilePromoCardProps {
	onClose: () => void
	pictureHeight: number
	onCollapse?: () => void
	id?: string
}

function CardButtons({
	onClose,
	onCollapse,
	floating,
}: {
	onClose: () => void
	onCollapse?: () => void
	floating: boolean
}) {
	const base =
		'grid cursor-pointer place-items-center rounded-full bg-glass-modal text-fg-muted shadow-sm transition-ui size-8 hover:text-fg-strong focus-visible:focus-ring'

	return (
		<div
			className={
				floating ? 'contents' : 'flex items-center justify-between px-1 pt-1'
			}
		>
			<button
				type="button"
				aria-label={t('ui.common.close')}
				onClick={onClose}
				className={`${base} ${floating ? 'absolute top-2 end-2' : 'order-2'}`}
			>
				<Icon name="close" size={14} aria-hidden="true" />
			</button>
			{onCollapse && (
				<button
					type="button"
					aria-label={t('mobilePromo.collapse')}
					onClick={onCollapse}
					className={`${base} ${floating ? 'absolute top-2 start-2' : 'order-1'}`}
				>
					<Icon name="chevronDown" size={14} aria-hidden="true" />
				</button>
			)}
		</div>
	)
}

export function MobilePromoCard({
	onClose,
	pictureHeight,
	onCollapse,
	id,
}: MobilePromoCardProps) {
	return (
		<div
			id={id}
			role="status"
			className="flex flex-col gap-3 p-3 border shadow-xl rounded-widget border-line bg-glass-modal"
		>
			{pictureHeight > 0 && (
				<div
					className="relative overflow-hidden rounded-2xl bg-brand-fill"
					style={{ height: pictureHeight }}
				>
					<img
						src={phonesArt}
						alt=""
						width={328}
						height={200}
						className="object-cover object-bottom size-full"
					/>
					<CardButtons onClose={onClose} onCollapse={onCollapse} floating />
				</div>
			)}
			{pictureHeight === 0 && (
				<CardButtons onClose={onClose} onCollapse={onCollapse} floating={false} />
			)}
			<div className="flex items-center gap-3 px-1 pb-1">
				<div className="flex flex-col flex-1 min-w-0 gap-1.5">
					<span className="text-sm font-bold leading-relaxed text-fg-strong">
						{t('mobilePromo.title')}
					</span>
					<span className="text-xs leading-loose text-fg-muted">
						{t('mobilePromo.text')}
					</span>
					<a
						href={MOBILE_PROMO_URL}
						target="_blank"
						rel="noopener noreferrer"
						onClick={() => Analytics.event('mobile_promo_link_opened')}
						className="flex items-center gap-1 text-xs font-bold rounded-sm w-fit text-brand transition-ui hover:underline focus-visible:focus-ring"
					>
						{t('mobilePromo.link')}
						<Icon name="externalLink" size={12} aria-hidden="true" />
					</a>
				</div>
				<QrCode
					text={MOBILE_PROMO_URL}
					label={t('mobilePromo.qrLabel')}
					className="overflow-hidden border size-31 shrink-0 rounded-2xl border-line"
				/>
			</div>
		</div>
	)
}
