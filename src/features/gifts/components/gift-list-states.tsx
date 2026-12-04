import { t } from '@/common/i18n'
import { Button, EmptyState } from '@/components/ui'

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
		<EmptyState
			icon="alert"
			title={t('gifts.list.errorTitle')}
			description={t('gifts.list.errorHint')}
			className="h-57 py-0"
			action={
				<Button color="brand" size="sm" onClick={onRetry} className="h-9 w-38">
					{t('gifts.row.retry')}
				</Button>
			}
		/>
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
			<p className="text-lg font-extrabold text-fg-strong">{title}</p>
			<p className="text-sm text-fg">{hint}</p>
		</div>
	)
}
