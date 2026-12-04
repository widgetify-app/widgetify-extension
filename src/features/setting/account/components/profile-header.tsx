import { t } from '@/common/i18n'
import { useRef, useState } from 'react'
import moment from 'jalali-moment'
import {
	AvatarComponent,
	Button,
	PopoverMenu,
	PopoverMenuItem,
	Tooltip,
} from '@/components/ui'
import { UserCoin } from '@/components/user-coin'
import { Icon } from '@/icons'
import { useAuth } from '@/context/auth.context'
import {
	formatVipExpiryDate,
	formatVipRemaining,
} from '@/features/setting/utils/vip-expiry'
import { callEvent } from '@/common/utils/call-event'

interface ProfileHeaderProps {
	onUploadFile: (file: File) => void
	onSelectFromGallery: () => void
}

const SHOWN_BADGES = 5

export const ProfileHeader = ({
	onUploadFile,
	onSelectFromGallery,
}: ProfileHeaderProps) => {
	const { user } = useAuth()
	const [menuOpen, setMenuOpen] = useState(false)
	const avatarAnchorRef = useRef<HTMLButtonElement>(null)
	const fileInputRef = useRef<HTMLInputElement>(null)

	const badges = user?.badges || []
	const vipRemaining = formatVipRemaining(user?.vipExpiresAt)
	const vipExpiryDate = formatVipExpiryDate(user?.vipExpiresAt)

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		if (file) {
			onUploadFile(file)
		}
		e.target.value = ''
	}

	const joined = (
		<span className="text-2xs text-fg-faint">
			{t('setting.profileHeader.joinedPrefix')}{' '}
			{moment(user?.joinedAt).locale('fa').format('jMMMM jYYYY')}
		</span>
	)

	return (
		<div className="flex items-center gap-4 p-4 border bg-surface-2 border-surface-3 rounded-widget">
			<input
				ref={fileInputRef}
				type="file"
				accept="image/png,image/jpeg,image/webp"
				className="hidden"
				onChange={handleFileChange}
			/>

			<button
				ref={avatarAnchorRef}
				type="button"
				aria-label={t('setting.profileHeader.changeAvatar')}
				aria-haspopup="menu"
				aria-expanded={menuOpen}
				onClick={() => setMenuOpen((prev) => !prev)}
				className="relative rounded-full cursor-pointer shrink-0 focus-visible:focus-ring"
			>
				<AvatarComponent
					url={user?.avatar || ''}
					placeholder={user?.name || t('setting.profileHeader.userFallback')}
					size="xl"
					className="w-16 h-16 text-2xl ring-4 ring-brand-fill-2"
				/>
				<span
					aria-hidden="true"
					className="absolute p-1 rounded-full -bottom-0.5 -left-0.5 text-on-brand bg-brand transition-ui hover:scale-110"
				>
					<Icon name="camera" size={12} />
				</span>
			</button>

			<PopoverMenu
				isOpen={menuOpen}
				onClose={() => setMenuOpen(false)}
				triggerRef={avatarAnchorRef}
				placement="bottom-center"
				width={200}
			>
				<PopoverMenuItem
					icon={<Icon name="uploadImage" size={14} />}
					label={t('setting.profileHeader.uploadFromDevice')}
					onClick={() => {
						setMenuOpen(false)
						fileInputRef.current?.click()
					}}
				/>
				<PopoverMenuItem
					icon={<Icon name="image" size={14} />}
					label={t('setting.profileHeader.pickFromGallery')}
					onClick={() => {
						setMenuOpen(false)
						onSelectFromGallery()
					}}
				/>
			</PopoverMenu>

			<div className="flex flex-col flex-1 min-w-0 gap-0.5">
				<h2 className="text-lg font-bold truncate text-fg-strong">
					{user?.name || t('setting.profileHeader.userFallback')}
				</h2>
				<p dir="ltr" className="text-sm text-right truncate text-fg-muted">
					@{user?.username || '-'}
				</p>
				{badges.length > 0 ? (
					<ul className="flex items-center gap-1 mt-1">
						{badges.slice(0, SHOWN_BADGES).map((badge, i) => (
							<li key={`${badge.id}-${i}`}>
								<Tooltip content={badge.label} position="top" delay={150}>
									<img
										src={badge.icon}
										alt={badge.label}
										className="object-contain w-6 h-6"
									/>
								</Tooltip>
							</li>
						))}
						{badges.length > SHOWN_BADGES && (
							<li className="grid h-6 px-1.5 font-bold rounded-lg place-items-center text-3xs bg-fill-2 text-fg-muted">
								+{badges.length - SHOWN_BADGES}
							</li>
						)}
					</ul>
				) : (
					<span className="mt-1">{joined}</span>
				)}
			</div>

			<div className="flex flex-col items-end gap-2 shrink-0">
				<div className="flex items-center gap-2">
					<button
						type="button"
						aria-label={t('setting.profileHeader.buyCoins')}
						onClick={() => callEvent('openMarketModal', { tab: 'coins' })}
						className="block cursor-pointer rounded-2xl focus-visible:focus-ring"
					>
						<UserCoin coins={user?.coins || 0} />
					</button>
					{user?.vipExpiresAt ? (
						<Tooltip
							content={
								vipExpiryDate
									? t('setting.profileHeader.validUntil', {
											p0: vipExpiryDate,
										})
									: t('setting.profileHeader.proSubscription')
							}
						>
							<Button
								type="button"
								onClick={() => callEvent('openSettings', 'vip')}
								variant="outline"
								color="vip"
								size="sm"
								rounded="2xl"
								className="px-2.5 font-bold"
							>
								<Icon name="diamond" size={12} />
								<span>
									{t('setting.profileHeader.proCreditLabel')}{' '}
									{vipRemaining}
								</span>
							</Button>
						</Tooltip>
					) : user?.isVip ? (
						<Button
							type="button"
							onClick={() => callEvent('openSettings', 'vip')}
							variant="outline"
							color="vip"
							size="sm"
							rounded="2xl"
							className="px-2.5 font-bold"
						>
							<Icon name="diamond" size={12} />
							<span>{t('setting.profileHeader.proSubscription')}</span>
						</Button>
					) : null}
				</div>
				{badges.length > 0 && joined}
			</div>
		</div>
	)
}
