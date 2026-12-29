import { t } from '@/common/i18n'
import { Motion } from '@/common/motion'
import { cn } from '@/common/utils/cn'
import { Icon } from '@/icons'

interface FavouriteButtonProps {
	name: string
	favourite: boolean
	onToggle: () => void
	className?: string
}

export function FavouriteButton({
	name,
	favourite,
	onToggle,
	className,
}: FavouriteButtonProps) {
	return (
		<button
			type="button"
			onClick={(event) => {
				event.stopPropagation()
				onToggle()
			}}
			aria-pressed={favourite}
			aria-label={
				favourite
					? t('market.wallpaperBrowser.favoriteRemoveAria', { p0: name })
					: t('market.wallpaperBrowser.favoriteAddAria', { p0: name })
			}
			className={cn(
				'group/favourite grid cursor-pointer shrink-0 place-items-center rounded-full transition-transform duration-200 ease-out hover:scale-110 active:scale-90 focus-visible:focus-ring',
				className
			)}
		>
			<Motion.span
				animate={favourite ? { scale: [1, 1.35, 1] } : { scale: 1 }}
				transition={{ duration: 0.3, ease: 'easeOut' }}
				className="grid place-items-center"
			>
				<Icon
					name={favourite ? 'heart' : 'outlineHeart'}
					size={16}
					className={cn(
						'transition-colors duration-200',
						favourite
							? 'text-danger'
							: 'text-current group-hover/favourite:text-danger'
					)}
				/>
			</Motion.span>
		</button>
	)
}
