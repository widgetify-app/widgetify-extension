import { t } from '@/common/i18n'
import { Icon } from '@/icons'

export function GiftListSkeleton() {
	return (
		<div
			role="status"
			aria-label={t('ui.common.loading')}
			className="flex flex-col gap-3"
		>
			{[0, 1].map((index) => (
				<div
					key={index}
					className="flex h-27 animate-pulse items-center gap-3.5 rounded-2xl border border-line bg-fill px-3.5 py-2"
				>
					<span className="block size-18 shrink-0 rounded-xl bg-fill-2" />
					<div className="flex flex-col flex-1 gap-2.5">
						<span className="block h-3.5 w-40 rounded-lg bg-fill-3" />
						<span className="block h-2.5 w-56 max-w-full rounded-lg bg-fill-2" />
						<span className="block h-2.5 w-20 rounded-lg bg-fill-2" />
					</div>
					<div className="flex flex-col items-center gap-2.5">
						<span className="block h-3.5 w-22 rounded-lg bg-fill-2" />
						<span className="block h-9 w-34 rounded-xl bg-fill-3" />
					</div>
				</div>
			))}
		</div>
	)
}

interface GiftListErrorProps {
	onRetry: () => void
}

export function GiftListError({ onRetry }: GiftListErrorProps) {
	return (
		<div className="flex h-57 flex-col items-center justify-center gap-1.5 text-center">
			<Icon name="alert" size={24} className="text-warning" />
			<div className="text-lg font-extrabold text-fg-strong">
				{t('gifts.list.errorTitle')}
			</div>
			<div className="text-sm text-fg">{t('gifts.list.errorHint')}</div>
			<button
				type="button"
				onClick={onRetry}
				className="mt-2 h-9 w-38 cursor-pointer rounded-xl bg-brand text-sm font-bold text-on-brand transition-ui hover:bg-brand-hover focus-visible:focus-ring"
			>
				{t('gifts.row.retry')}
			</button>
		</div>
	)
}

interface GiftListEmptyProps {
	src: string
	title: string
	hint: string
}

export function GiftListEmpty({ src, title, hint }: GiftListEmptyProps) {
	return (
		<div className="flex h-57 flex-col items-center justify-center gap-1.5 text-center">
			<img
				src={src}
				alt=""
				width={88}
				height={88}
				className="object-contain size-22"
			/>
			<div className="text-lg font-extrabold text-fg-strong">{title}</div>
			<div className="text-sm text-fg">{hint}</div>
		</div>
	)
}
