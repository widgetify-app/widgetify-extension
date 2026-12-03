import { useState } from 'react'
import { useGeneralSetting } from '@/context/general-setting.context'
import { Icon } from '@/icons'
import { ConfirmationModal } from '@/components/ui'
import Analytics from '@/analytics'
import { NavIconButton } from './nav-icon-button'
import { t } from '@/common/i18n'
import { getFromStorage, setToStorage } from '@/common/storage'
import { getBlurModeToggleAction } from '../utils/blur-mode'

export function BlurModeButton() {
	const { blurMode, updateSetting } = useGeneralSetting()
	const [showConfirm, setShowConfirm] = useState(false)

	const applyBlurMode = (value: boolean) => {
		updateSetting('blurMode', value)
		Analytics.event('blur_mode_toggled', { enabled: value })
	}

	const handleBlurModeToggle = async () => {
		const hasConfirmed = blurMode
			? null
			: await getFromStorage('blurModeConfirmed').catch(() => {
					Analytics.event('blur_mode_confirmation_read_failed')
					return null
				})
		const action = getBlurModeToggleAction(blurMode, hasConfirmed)

		if (action === 'confirm') {
			setShowConfirm(true)
			Analytics.event('blurModeConfirm')
		} else {
			applyBlurMode(action === 'enable')
		}
	}

	const handleConfirm = () => {
		void setToStorage('blurModeConfirmed', true).catch(() => {
			Analytics.event('blur_mode_confirmation_save_failed')
		})
		applyBlurMode(true)
		setShowConfirm(false)
	}

	return (
		<>
			<NavIconButton
				icon={blurMode ? 'outlineEye' : 'outlineEyeSlash'}
				label={t('navbar.blur.title')}
				pressed={blurMode}
				onClick={handleBlurModeToggle}
			/>

			<ConfirmationModal
				isOpen={showConfirm}
				onClose={() => setShowConfirm(false)}
				onConfirm={handleConfirm}
				variant="brand"
				title={t('navbar.blur.confirmTitle')}
				icon={<Icon name="userSecret" />}
				message={<div>{t('navbar.blur.confirmBody')}</div>}
				confirmText={t('navbar.blur.confirm')}
				cancelText={t('navbar.blur.cancel')}
			/>
		</>
	)
}
