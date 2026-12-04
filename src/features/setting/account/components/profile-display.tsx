import { t } from '@/common/i18n'
import moment from 'jalali-moment'
import { Alert } from '@/components/ui'
import { ProfileHeader } from './profile-header'
import type React from 'react'
import { AddPhoneModal } from './modals/add-phone-modal'
import { useAuth } from '@/context/auth.context'
import Analytics from '@/analytics'
import { ChangeGenderModal } from './modals/edit-gender'
import { ChangeBirthdayModal } from './modals/edit-birthday'
import { ChangeOccupationModal } from './modals/edit-occupation'
import { ChangeInterestsModal } from './modals/edit-interests'
import { ChangeNameModal } from './modals/edit-name'
import { ChangeCityModal } from './modals/edit-city'
import { AddEmailModal } from './modals/add-email-modal'
import { ChangeUsernameModal } from './modals/edit-username'
import { AvatarCropModal } from './modals/avatar-crop-modal'
import { GalleryPickerModal } from '@/components/gallery'
import type { GalleryAsset } from '@/services/gallery/get-gallery-assets.hook'
import { useUpdateUserProfile } from '@/services/auth/auth-service.hook'
import { showToast } from '@/common/toast'
import { Icon } from '@/icons'
import { cn } from '@/common/utils/cn'
import { useState } from 'react'

const SHOWN_INTERESTS = 3

const genderLabel = (gender: 'MALE' | 'FEMALE' | 'OTHER' | null | undefined) => {
	if (gender === 'MALE') return t('setting.profile.genderMale')
	if (gender === 'FEMALE') return t('setting.profile.genderFemale')
	if (gender === 'OTHER') return t('setting.modal.gender.preferNot')
	return null
}

const formatJalaliDate = (dateString: string | null | undefined): string | null => {
	if (!dateString) return null
	try {
		const jalaliDate = moment(dateString, 'jYYYY-jMM-jDD')
		return jalaliDate.isValid()
			? jalaliDate.locale('fa').format('jD jMMMM jYYYY')
			: dateString
	} catch {
		return dateString || '-'
	}
}

export const ProfileDisplay = () => {
	const { refetchUser, user } = useAuth()
	const [showModal, setShowModal] = useState(false)
	const [showGallery, setShowGallery] = useState(false)
	const [cropImage, setCropImage] = useState<string | null>(null)
	const updateProfileMutation = useUpdateUserProfile()
	const interests = user?.interests ?? []

	const showEditBadge = (field: string) => {
		if (!user?.progressbar) return false
		return (
			user.progressbar.findIndex((f) => f.field === field && f.isDone === true) < 0
		)
	}

	const onCloseModal = () => {
		setShowModal(false)
		refetchUser()
		Analytics.event('close_add_phone_modal')
	}

	const clickToShow = () => {
		setShowModal(true)
		Analytics.event('open_add_phone_modal')
	}

	const handleUploadFile = (file: File) => {
		if (file.size > 2 * 1024 * 1024) {
			showToast(t('setting.profile.photoSizeError'), 'error')
			return
		}
		const validTypes = ['image/png', 'image/jpeg', 'image/webp']
		if (!validTypes.includes(file.type)) {
			showToast(t('setting.profile.photoTypeError'), 'error')
			return
		}
		setCropImage(URL.createObjectURL(file))
		Analytics.event('edit_avatar_file_selected')
	}

	const handleCropComplete = async (croppedFile: File) => {
		try {
			const formData = new FormData()
			formData.append('avatar', croppedFile)
			await updateProfileMutation.mutateAsync(formData)
			await refetchUser()
			Analytics.event('avatar_updated')
			if (cropImage) {
				URL.revokeObjectURL(cropImage)
				setCropImage(null)
			}
		} catch {
			showToast(t('setting.profile.uploadError'), 'error')
		}
	}

	const handleCropCancel = () => {
		if (cropImage) {
			URL.revokeObjectURL(cropImage)
			setCropImage(null)
		}
	}

	const onSelectAvatarAsset = async (asset: GalleryAsset) => {
		setShowGallery(false)
		try {
			const formData = new FormData()
			formData.append('avatarKey', asset.id)
			await updateProfileMutation.mutateAsync(formData)
			await refetchUser()
			Analytics.event('avatar_updated_from_gallery')
		} catch {
			showToast(t('setting.profile.avatarChangeError'), 'error')
		}
	}

	return (
		<div className="flex flex-col space-y-4">
			<ProfileHeader
				onUploadFile={handleUploadFile}
				onSelectFromGallery={() => {
					setShowGallery(true)
					Analytics.event('gallery_avatar_opened')
				}}
			/>

			<ProfileGroup
				title={t('setting.profile.accountGroup')}
				hint={t('setting.profile.accountGroupHint')}
			>
				<ProfileRow
					label={t('setting.modal.username.label')}
					value={user?.username}
					isLtr
					EditModal={ChangeUsernameModal}
					modalValue={user?.username}
					onSaved={refetchUser}
				/>
				<ProfileRow
					label={t('setting.modal.email.label')}
					value={user?.email}
					isLtr
					note={t('setting.profile.signInField')}
					EditModal={showEditBadge('email') ? AddEmailModal : undefined}
					onSaved={refetchUser}
				/>
				<ProfileRow
					label={t('setting.modal.phone.label')}
					value={user?.phone}
					isLtr
					note={t('setting.profile.signInField')}
					onOpen={user?.phone ? undefined : clickToShow}
				/>
			</ProfileGroup>

			<ProfileGroup
				title={t('setting.profile.aboutGroup')}
				hint={t('setting.profile.aboutGroupHint')}
			>
				<ProfileRow
					label={t('setting.profile.fullNameLabel')}
					value={user?.name}
					EditModal={ChangeNameModal}
					modalValue={user?.name}
					onSaved={refetchUser}
				/>
				<ProfileRow
					label={t('setting.profile.genderLabel')}
					value={genderLabel(user?.gender)}
					EditModal={ChangeGenderModal}
					modalValue={user?.gender}
					onSaved={refetchUser}
				/>
				<ProfileRow
					label={t('setting.profile.birthdayLabel')}
					value={formatJalaliDate(user?.birthDate)}
					EditModal={
						user?.isBirthDateEditable ? ChangeBirthdayModal : undefined
					}
					modalValue={user?.birthDate}
					onSaved={refetchUser}
				/>
				<ProfileRow
					label={t('setting.profile.occupationLabel')}
					value={user?.occupation?.label}
					EditModal={ChangeOccupationModal}
					modalValue={user?.occupation}
					onSaved={refetchUser}
				/>
				<ProfileRow
					label={t('setting.profile.interestsLabel')}
					value={
						interests.length > 0 && (
							<span className="flex gap-1 overflow-hidden">
								{interests.slice(0, SHOWN_INTERESTS).map((interest) => (
									<span
										key={interest.id}
										className="inline-flex items-center h-6 px-2 font-medium rounded-full text-2xs whitespace-nowrap bg-fill-2 text-fg"
									>
										{interest.label}
									</span>
								))}
								{interests.length > SHOWN_INTERESTS && (
									<span className="inline-flex items-center h-6 px-2 font-medium rounded-full text-2xs bg-fill-2 text-fg">
										+{interests.length - SHOWN_INTERESTS}
									</span>
								)}
							</span>
						)
					}
					EditModal={ChangeInterestsModal}
					modalValue={interests}
					onSaved={refetchUser}
				/>
				<ProfileRow
					label={t('setting.profile.cityLabel')}
					value={user?.city?.name}
					EditModal={ChangeCityModal}
					modalValue={user?.city}
					onSaved={refetchUser}
				/>
			</ProfileGroup>

			{user?.inCache && (
				<div className="pt-2">
					<Alert tone="danger" icon="offline">
						{t('setting.profile.offlineHint')}
					</Alert>
				</div>
			)}
			{cropImage && (
				<AvatarCropModal
					show={true}
					image={cropImage}
					onClose={handleCropCancel}
					onCropComplete={handleCropComplete}
					isUploading={updateProfileMutation.isPending}
				/>
			)}

			<GalleryPickerModal
				isOpen={showGallery}
				onClose={() => setShowGallery(false)}
				type="AVATAR"
				title={t('setting.profile.avatarGallery')}
				onSelect={onSelectAvatarAsset}
				selectedAssetUrl={user?.avatar}
			/>

			<AddPhoneModal isOpen={showModal} onClose={() => onCloseModal()} />
		</div>
	)
}

type EditModalProps = {
	show: boolean
	onClose: (type: 'success' | 'cancel') => void
	currentValue?: any
}

function ProfileGroup({
	title,
	hint,
	children,
}: {
	title: string
	hint: string
	children: React.ReactNode
}) {
	return (
		<section aria-label={title} className="flex flex-col gap-2">
			<div className="flex flex-col gap-0.5">
				<h3 className="text-sm font-bold text-fg-strong">{title}</h3>
				<p className="text-xs font-light leading-relaxed text-fg-muted">{hint}</p>
			</div>
			<div className="flex flex-col p-1.5 border rounded-2xl bg-surface-2 border-surface-3">
				{children}
			</div>
		</section>
	)
}

function ProfileRow({
	label,
	value,
	isLtr = false,
	note,
	EditModal,
	modalValue,
	onSaved,
	onOpen,
}: {
	label: string
	value?: React.ReactNode
	isLtr?: boolean
	note?: string
	EditModal?: React.ComponentType<EditModalProps>
	modalValue?: any
	onSaved?: () => void
	onOpen?: () => void
}) {
	const [show, setShow] = useState(false)
	const editable = Boolean(EditModal || onOpen)
	const rowClass =
		'flex items-center w-full gap-3 px-3 py-2 min-h-14 rounded-xl text-start'

	const content = (
		<span className="flex flex-col flex-1 min-w-0 gap-0.5">
			<span className="text-xs text-fg-muted">{label}</span>
			{value ? (
				<span
					dir={isLtr ? 'ltr' : undefined}
					className={cn(
						'text-sm font-semibold truncate text-fg-strong',
						isLtr && 'text-right'
					)}
				>
					{value}
				</span>
			) : (
				<span className="text-sm font-semibold text-brand">
					{t('setting.profile.addValue')}
				</span>
			)}
		</span>
	)

	if (!editable) {
		return (
			<div className={rowClass}>
				{content}
				{note && (
					<span className="text-xs font-light whitespace-nowrap text-fg-faint">
						{note}
					</span>
				)}
			</div>
		)
	}

	const onClose = (type: 'success' | 'cancel') => {
		if (type === 'success') onSaved?.()
		setShow(false)
	}

	return (
		<>
			<button
				type="button"
				className={cn(
					rowClass,
					'cursor-pointer hover:bg-fill transition-ui focus-visible:focus-ring'
				)}
				onClick={() => (onOpen ? onOpen() : setShow(true))}
			>
				{content}
				<Icon name="chevronLeft" size={16} className="shrink-0 text-fg-faint" />
			</button>
			{EditModal && show && (
				<EditModal show={true} onClose={onClose} currentValue={modalValue} />
			)}
		</>
	)
}
