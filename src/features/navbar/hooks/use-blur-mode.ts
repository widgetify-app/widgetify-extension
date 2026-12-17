import { useState } from 'react'
import Analytics from '@/analytics'
import { getFromStorage, setToStorage } from '@/common/storage'
import { useGeneralSetting } from '@/context/general-setting.context'
import { getBlurModeToggleAction } from '../utils/blur-mode'

type BlurModeAction = ReturnType<typeof getBlurModeToggleAction>

export function useBlurMode() {
	const { blurMode, updateSetting } = useGeneralSetting()
	const [showConfirm, setShowConfirm] = useState(false)

	const applyBlurMode = (value: boolean) => {
		updateSetting('blurMode', value)
		Analytics.event('blur_mode_toggled', { enabled: value })
	}

	const toggle = async (): Promise<BlurModeAction> => {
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

		return action
	}

	const confirm = () => {
		void setToStorage('blurModeConfirmed', true).catch(() => {
			Analytics.event('blur_mode_confirmation_save_failed')
		})
		applyBlurMode(true)
		setShowConfirm(false)
	}

	const cancel = () => setShowConfirm(false)

	return { blurMode, showConfirm, toggle, confirm, cancel }
}
