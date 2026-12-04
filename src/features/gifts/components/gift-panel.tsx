import { t } from '@/common/i18n'
import mascot from '@/assets/images/gifts/mascot-gift.webp'
import { Icon } from '@/icons'

interface GiftPanelProps {
	title: string
	lines: string[]
	onClose: () => void
}

export function GiftPanel({ title, lines, onClose }: GiftPanelProps) {
	return (
		<aside className="relative order-first h-37.5 shrink-0 overflow-hidden gift-banner-art min-[1056px]:order-last min-[1056px]:h-auto min-[1056px]:w-96 min-[1056px]:gift-panel-art">
			<img
				src={mascot}
				alt={t('gifts.modal.mascotAlt')}
				width={378}
				height={548}
				className="absolute block max-w-none h-66.75 w-46 -left-2.75 -top-5.5 min-[1056px]:-left-5.5 min-[1056px]:top-10 min-[1056px]:h-137 min-[1056px]:w-94.5"
			/>
			<button
				type="button"
				aria-label={t('ui.common.close')}
				onClick={onClose}
				className="absolute flex cursor-pointer items-center justify-center rounded-lg bg-glass-surface-3 size-8 start-2.5 top-2.5 text-fg transition-ui hover:bg-glass-surface-2 focus-visible:focus-ring min-[1056px]:start-auto min-[1056px]:end-3.5 min-[1056px]:top-3.5"
			>
				<Icon name="close" size={16} />
			</button>
			<div className="absolute inset-x-0 bottom-0 hidden h-36 pointer-events-none gift-panel-fade min-[1056px]:[@media(max-height:660px)]:block" />
			<div className="absolute bottom-4 start-4 text-start min-[1056px]:bottom-5.5 min-[1056px]:start-6 min-[1056px]:w-59">
				<div className="text-lg font-black leading-tight text-fg-strong whitespace-nowrap min-[1056px]:text-2xl">
					{title}
				</div>
				{lines.map((line) => (
					<div
						key={line}
						className="text-xs leading-relaxed text-fg min-[1056px]:text-sm"
					>
						{line}
					</div>
				))}
			</div>
		</aside>
	)
}
