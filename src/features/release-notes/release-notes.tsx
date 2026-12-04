import { type ReactNode, useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { t, type MessageKey } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { Button, Modal } from '@/components/ui'
import christmasArt from '@/assets/images/release-notes/christmas.webp'

type UpdateReleaseNotesModalProps = {
	isOpen: boolean
	onClose: () => void
	counterValue?: number | null
}

interface ReleaseHighlight {
	id: string
	preview: ReactNode
	titleKey: MessageKey
	bodyKey: MessageKey
}

const LINE = 'h-1 rounded-xs bg-fill-2'
const SOFT_BLOCK = 'rounded-sm bg-brand-fill'

const RELEASE_HIGHLIGHTS: ReleaseHighlight[] = [
	{
		id: 'notifications',
		preview: (
			<span className="relative flex items-center w-12 gap-1 p-1 rounded-sm bg-surface">
				<span className={cn(SOFT_BLOCK, 'size-3.5 shrink-0')} />
				<span className="flex flex-col flex-1 gap-0.75">
					<span className={cn(LINE, 'w-full')} />
					<span className={cn(LINE, 'w-2/3')} />
				</span>
				<span className="absolute rounded-full -top-1 -left-1 size-2.5 bg-danger ring-2 ring-surface-2" />
			</span>
		),
		titleKey: 'releaseNotes.item.notifications.title',
		bodyKey: 'releaseNotes.item.notifications.body',
	},
	{
		id: 'gifts',
		preview: (
			<svg aria-hidden="true" viewBox="0 0 32 30" className="h-8">
				<g className="text-danger" fill="currentColor">
					<path d="M16 9 C12 2 6 3 7.5 7 C8.5 9.5 13 9.5 16 9 Z" />
					<path d="M16 9 C20 2 26 3 24.5 7 C23.5 9.5 19 9.5 16 9 Z" />
				</g>
				<g className="text-brand" fill="currentColor">
					<rect x="3" y="10" width="26" height="6" rx="1.5" />
					<rect x="5" y="17" width="22" height="12" rx="1.5" />
				</g>
				<g className="text-danger" fill="currentColor">
					<rect x="14" y="10" width="4" height="19" />
					<circle cx="16" cy="9" r="2.5" />
				</g>
				<rect
					x="5"
					y="11"
					width="8"
					height="1.5"
					rx="0.75"
					className="text-image-fg"
					fill="currentColor"
					opacity="0.35"
				/>
			</svg>
		),
		titleKey: 'releaseNotes.item.gifts.title',
		bodyKey: 'releaseNotes.item.gifts.body',
	},
	{
		id: 'notes',
		preview: (
			<span className="flex flex-col w-full gap-1 px-2">
				<span className="w-7 h-1.5 rounded-xs bg-fg-faint" />
				<span className="flex items-center gap-1">
					<span className="rounded-xs size-2 bg-brand" />
					<span className={cn(LINE, 'flex-1')} />
				</span>
				<span className="flex items-center gap-1">
					<span className="border rounded-xs size-2 border-fg-faint" />
					<span className={cn(LINE, 'flex-1')} />
				</span>
			</span>
		),
		titleKey: 'releaseNotes.item.notes.title',
		bodyKey: 'releaseNotes.item.notes.body',
	},
	{
		id: 'habits',
		preview: (
			<span className="grid grid-cols-5 gap-0.5">
				{[1, 1, 0, 1, 1, 1, 0, 1, 1, 0].map((done, day) => (
					<span
						key={day}
						className={cn(
							'size-2 rounded-xs',
							done ? 'bg-brand' : 'bg-fill-2'
						)}
					/>
				))}
			</span>
		),
		titleKey: 'releaseNotes.item.habits.title',
		bodyKey: 'releaseNotes.item.habits.body',
	},
	{
		id: 'speed',
		preview: (
			<span className="flex items-center gap-1">
				<span className="flex flex-col items-end gap-0.75">
					<span className={cn(LINE, 'w-3')} />
					<span className={cn(LINE, 'w-2')} />
					<span className={cn(LINE, 'w-3')} />
				</span>
				<span className="w-7 h-6 border rounded-sm bg-glass-surface border-surface-3" />
			</span>
		),
		titleKey: 'releaseNotes.item.speed.title',
		bodyKey: 'releaseNotes.item.speed.body',
	},
]

export const UpdateReleaseNotesModal = ({
	isOpen,
	onClose,
	counterValue,
}: UpdateReleaseNotesModalProps) => {
	const [counter, setCounter] = useState<number>(0)

	useEffect(() => {
		if (isOpen && counterValue) {
			setCounter(counterValue)
			const interval = setInterval(() => {
				setCounter((prev) => {
					if (prev <= 1) {
						clearInterval(interval)
						return 0
					}
					return prev - 1
				})
			}, 1000)
			return () => clearInterval(interval)
		}

		setCounter(0)
	}, [isOpen, counterValue])

	const handleClose = () => {
		Analytics.event('release_notes_closed')
		onClose()
	}

	return (
		<Modal
			isOpen={isOpen}
			onClose={handleClose}
			size="xl"
			className="max-w-3xl"
			showCloseButton={false}
			closeOnBackdropClick={false}
			closeLabel={t('ui.common.close')}
		>
			<div className="flex flex-col gap-3.5 select-none text-right">
				<section className="overflow-hidden rounded-2xl bg-brand">
					<img
						src={christmasArt}
						alt={t('releaseNotes.title')}
						className="block w-full aspect-[2000/711]"
						draggable={false}
					/>
				</section>

				<ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
					{RELEASE_HIGHLIGHTS.map((item, index) => (
						<li
							key={item.id}
							className={cn(
								'flex items-center gap-3 p-2',
								index === RELEASE_HIGHLIGHTS.length - 1 && 'sm:col-span-2'
							)}
						>
							<span
								aria-hidden="true"
								className="flex items-center justify-center w-16 h-11 overflow-hidden border shrink-0 rounded-xl bg-surface-2 border-surface-3"
							>
								{item.preview}
							</span>
							<span className="flex flex-col gap-0.5">
								<span className="text-sm font-bold text-fg-strong">
									{t(item.titleKey)}
								</span>
								<span className="text-xs leading-relaxed text-fg-muted">
									{t(item.bodyKey)}
								</span>
							</span>
						</li>
					))}
				</ul>

				<div className="flex justify-end pt-2.5 border-t border-line">
					<Button
						type="button"
						size="sm"
						color="brand"
						onClick={handleClose}
						disabled={counter > 0}
						className="h-10 px-8 text-xs font-bold shadow-sm"
						rounded="xl"
					>
						{counter > 0
							? t('releaseNotes.wait', {
									seconds: counter.toLocaleString('fa-IR'),
								})
							: t('releaseNotes.go')}
					</Button>
				</div>
			</div>
		</Modal>
	)
}
