import { t } from '@/common/i18n'
import { Icon } from '@/icons'
import { GIFT_BOX } from '../constants'

interface GiftCardProps {
	title: string
	hint: string
	onOpen: () => void
	onClose: () => void
}

export function GiftCard({ title, hint, onOpen, onClose }: GiftCardProps) {
	return (
		<div
			role="status"
			className="relative border shadow-xl rounded-widget border-line bg-glass-modal transition-ui hover:border-brand-muted"
		>
			<button
				type="button"
				onClick={onOpen}
				className="flex items-center w-full gap-3 py-3.5 cursor-pointer ps-3.5 pe-13.5 text-start rounded-widget focus-visible:focus-ring"
			>
				<img
					src={GIFT_BOX.closed}
					alt={t('gifts.card.imageAlt')}
					width={64}
					height={64}
					className="object-contain size-16 shrink-0"
				/>
				<span className="flex flex-col flex-1 min-w-0 gap-0.5">
					<span className="text-sm font-bold leading-relaxed text-fg-strong">
						{title}
					</span>
					<span className="text-xs leading-loose text-fg">{hint}</span>
				</span>
			</button>
			<button
				type="button"
				aria-label={t('ui.common.close')}
				onClick={onClose}
				className="absolute grid -translate-y-1/2 rounded-full cursor-pointer end-3.5 top-1/2 size-8 place-items-center bg-fill text-fg transition-ui hover:bg-fill-2 hover:text-fg-strong focus-visible:focus-ring"
			>
				<Icon name="close" size={14} />
			</button>
		</div>
	)
}
