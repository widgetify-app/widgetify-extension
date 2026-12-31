import type { ReactNode } from 'react'
import toast from 'react-hot-toast'
import { t } from '@/common/i18n'
import { translateError } from '@/common/utils/translate-error'
import { Icon } from '@/icons'
import { cn } from '@/common/utils/cn'

type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastOptions {
	duration?: number
}

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null
	try {
		const AudioContextClass =
			window.AudioContext ||
			(window as unknown as { webkitAudioContext: typeof AudioContext })
				.webkitAudioContext
		if (!AudioContextClass) return null
		if (!audioCtx || audioCtx.state === 'closed') {
			audioCtx = new AudioContextClass()
		}
		if (audioCtx.state === 'suspended') {
			audioCtx.resume().catch(() => {})
		}
		return audioCtx
	} catch {
		return null
	}
}

const TOAST_SOUND_VOLUME = 0.55

function playTone(
	ctx: AudioContext,
	freq: number,
	start: number,
	duration: number,
	vol: number,
	type: OscillatorType = 'sine',
	endFreq?: number
) {
	const osc = ctx.createOscillator()
	const gain = ctx.createGain()

	osc.type = type
	osc.frequency.setValueAtTime(Math.max(1, freq), start)
	if (endFreq && endFreq > 0) {
		osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), start + duration)
	}

	gain.gain.setValueAtTime(0.0001, start)
	gain.gain.linearRampToValueAtTime(vol, start + 0.008)
	gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)

	osc.connect(gain)
	gain.connect(ctx.destination)

	osc.start(start)
	osc.stop(start + duration)
}

export function playNativeToastSound(
	type: ToastType,
	volume: number = TOAST_SOUND_VOLUME
) {
	try {
		const ctx = getAudioContext()
		if (!ctx) return

		const now = ctx.currentTime

		if (type === 'success') {
			playTone(ctx, 784, now, 0.28, volume * 0.65, 'sine')
			playTone(ctx, 1568, now, 0.22, volume * 0.18, 'triangle')
			playTone(ctx, 1046.5, now + 0.08, 0.38, volume * 0.8, 'sine')
			playTone(ctx, 1318.5, now + 0.08, 0.32, volume * 0.3, 'sine')
			playTone(ctx, 2093, now + 0.08, 0.26, volume * 0.18, 'triangle')
		} else if (type === 'error') {
			playTone(ctx, 200, now, 0.1, volume * 0.6, 'sine', 150)
			playTone(ctx, 150, now + 0.09, 0.14, volume * 0.7, 'sine', 100)
		} else if (type === 'warning') {
			playTone(ctx, 587.33, now, 0.18, volume * 0.55, 'sine')
			playTone(ctx, 880, now + 0.07, 0.26, volume * 0.7, 'sine')
			playTone(ctx, 1760, now + 0.07, 0.18, volume * 0.14, 'triangle')
		} else {
			playTone(ctx, 1100, now, 0.035, volume * 0.5, 'sine', 740)
			playTone(ctx, 784, now + 0.015, 0.2, volume * 0.65, 'sine')
			playTone(ctx, 1568, now + 0.015, 0.14, volume * 0.14, 'triangle')
		}
	} catch {}
}

const TOAST_THEMES: Record<
	ToastType,
	{
		container: string
		icon: ReactNode
		titleKey:
			| 'ui.toast.infoTitle'
			| 'ui.toast.errorTitle'
			| 'ui.toast.successTitle'
			| 'ui.toast.warningTitle'
		actionKey:
			| 'ui.toast.infoAction'
			| 'ui.toast.errorAction'
			| 'ui.toast.successAction'
			| 'ui.toast.warningAction'
		messageClass: string
	}
> = {
	info: {
		container: 'bg-[#18181b]/95 border-[rgba(255,255,255,0.1)] text-white',
		icon: (
			<div className="flex items-center justify-center w-8 h-8 text-white rounded-full select-none shrink-0 bg-[rgba(255,255,255,0.1)]">
				<Icon name="atSign" size={16} />
			</div>
		),
		titleKey: 'ui.toast.infoTitle' as const,
		actionKey: 'ui.toast.infoAction' as const,
		messageClass: 'text-[#d4d4d4]',
	},
	error: {
		container: 'bg-[#2a1317]/95 border-[#fb2c3640] text-white',
		icon: (
			<div className="flex items-center justify-center w-8 h-8 text-white bg-[#fb2c36] rounded-full shadow-sm select-none shrink-0">
				<Icon name="exclamation" size={12} />
			</div>
		),
		titleKey: 'ui.toast.errorTitle' as const,
		actionKey: 'ui.toast.errorAction' as const,
		messageClass: 'text-[#ffc9c9d9]',
	},
	success: {
		container: 'bg-[#142618]/95 border-[#00bc7d40] text-white',
		icon: (
			<div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#22c55e] text-black shadow-sm select-none">
				<Icon name="check" size={16} className="stroke-3" />
			</div>
		),
		titleKey: 'ui.toast.successTitle' as const,
		actionKey: 'ui.toast.successAction' as const,
		messageClass: 'text-[#a4f4cfd9]',
	},
	warning: {
		container: 'bg-[#2b2210]/95 border-[#fe9a0040] text-white',
		icon: (
			<div className="flex items-center justify-center w-8 h-8 text-black rounded-full shadow-sm select-none shrink-0 bg-[#fe9a00]">
				<Icon name="exclamation" size={12} />
			</div>
		),
		titleKey: 'ui.toast.warningTitle' as const,
		actionKey: 'ui.toast.warningAction' as const,
		messageClass: 'text-[#fee685d9]',
	},
}

export function showToast(
	message: string,
	type: ToastType = 'info',
	options?: ToastOptions
) {
	const theme = TOAST_THEMES[type] || TOAST_THEMES.info

	playNativeToastSound(type)

	return toast.custom(
		(toastItem) => (
			<div
				dir="rtl"
				className={cn(
					'w-full max-w-97.5 min-w-[320px] rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-xl backdrop-blur-xl border select-none transition-ui duration-200 pointer-events-auto',
					theme.container,
					toastItem.visible
						? 'opacity-100 translate-y-0 scale-100'
						: 'opacity-0 -translate-y-2 scale-95'
				)}
			>
				<div className="flex items-center flex-1 min-w-0 gap-3">
					{theme.icon}
					<div className="flex-1 min-w-0">
						<p className="m-0 text-sm font-bold leading-tight text-white truncate">
							{t(theme.titleKey)}
						</p>
						{message && (
							<p
								className={cn(
									'text-xs font-normal leading-relaxed m-0 mt-0.5 wrap-break-word line-clamp-2',
									theme.messageClass
								)}
							>
								{message}
							</p>
						)}
					</div>
				</div>

				<button
					type="button"
					onClick={() => toast.remove(toastItem.id, toastItem.toasterId)}
					className="shrink-0 px-3.5 py-1.5 rounded-xl bg-[rgba(255,255,255,0.1)] hover:bg-image-fill active:scale-95 text-xs font-semibold text-white transition-ui cursor-pointer select-none"
				>
					{t(theme.actionKey)}
				</button>
			</div>
		),
		{
			duration: options?.duration ?? 5000,
			position: 'top-center',
		}
	)
}

export function dismissToasts() {
	toast.dismiss()
}

export function removeToast(id: string) {
	toast.remove(id)
}

interface ActionToastOptions {
	title: string
	description?: string
	actionLabel: string
	onAction: () => void
	duration?: number
	position?: 'top-center' | 'bottom-center'
}

export function showActionToast({
	title,
	description,
	actionLabel,
	onAction,
	duration = 5000,
	position = 'bottom-center',
}: ActionToastOptions) {
	return toast.custom(
		(toastItem) => (
			<div
				dir="rtl"
				role="status"
				aria-live="polite"
				className={cn(
					'w-full max-w-md min-w-[300px] rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-xl backdrop-blur-xl border border-surface-3 bg-surface-2 text-fg-strong select-none transition-ui duration-200 pointer-events-auto',
					toastItem.visible
						? 'opacity-100 translate-y-0 scale-100'
						: 'opacity-0 translate-y-2 scale-95'
				)}
			>
				<div className="flex items-center flex-1 min-w-0 gap-3">
					<span className="flex items-center justify-center rounded-full size-8 shrink-0 bg-danger-fill text-danger">
						<Icon name="trash" size={14} />
					</span>
					<div className="flex-1 min-w-0">
						<p className="m-0 text-xs font-bold leading-tight text-fg-strong truncate">
							{title}
						</p>
						{description && (
							<p className="m-0 mt-0.5 text-2xs leading-relaxed text-fg-muted">
								{description}
							</p>
						)}
					</div>
				</div>
				<button
					type="button"
					onClick={onAction}
					className="inline-flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-xl bg-brand hover:opacity-90 active:scale-95 text-xs font-semibold text-on-brand transition-ui cursor-pointer select-none"
				>
					<Icon name="undo" size={14} />
					{actionLabel}
				</button>
			</div>
		),
		{
			duration,
			position,
		}
	)
}

export function autoFormatErrorToast(err: any) {
	const message = translateError(err)
	showToast(
		typeof message === 'string'
			? message
			: `${Object.keys(message)[0]}: ${Object.values(message)[0]}`,
		'error'
	)
}
