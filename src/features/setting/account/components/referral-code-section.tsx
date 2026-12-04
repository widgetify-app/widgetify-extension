import { useEffect, useState } from 'react'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { showToast } from '@/common/toast'
import { Button } from '@/components/ui'
import { Icon } from '@/icons'

const COPIED_MS = 2000

interface ReferralCodeSectionProps {
	code?: string
	loading?: boolean
}

function CodeSkeleton() {
	return (
		<div
			role="status"
			aria-label={t('ui.common.loading')}
			className="flex flex-col gap-3"
		>
			<div className="flex items-center gap-3">
				<span className="w-24 h-9 rounded-xl animate-pulse bg-fill-2" />
				<span className="flex-1" />
				<span className="h-5 rounded-full w-36 animate-pulse bg-fill-2" />
			</div>
			<span className="h-2.5 rounded-full w-64 max-w-full animate-pulse bg-fill-2" />
		</div>
	)
}

export const ReferralCodeSection = ({
	code,
	loading = false,
}: ReferralCodeSectionProps) => {
	const [copied, setCopied] = useState(false)

	useEffect(() => {
		if (!copied) return

		const reset = setTimeout(() => setCopied(false), COPIED_MS)

		return () => clearTimeout(reset)
	}, [copied])

	if (!loading && !code) return null

	const copy = async () => {
		if (!code) return

		try {
			await navigator.clipboard.writeText(code)
			setCopied(true)
			Analytics.event('referral_code_copied')
		} catch {
			showToast(t('setting.referral.copyError'), 'error')
			Analytics.event('referral_code_copy_failed')
		}
	}

	return (
		<section aria-label={t('setting.referral.title')} className="flex flex-col gap-3">
			<div className="flex items-center min-h-8">
				<h3 className="text-sm font-bold text-fg-strong">
					{t('setting.referral.title')}
				</h3>
			</div>
			<div className="flex flex-col gap-3 p-4 border rounded-2xl bg-surface-2 border-surface-3">
				{loading || !code ? (
					<CodeSkeleton />
				) : (
					<>
						<div className="flex items-center gap-3">
							<Button
								color={copied ? 'success' : 'brand'}
								rounded="xl"
								className="h-9 gap-1.5 px-4 text-sm font-bold shrink-0"
								icon={<Icon name={copied ? 'check' : 'copy'} size={16} />}
								aria-live="polite"
								onClick={copy}
							>
								{copied
									? t('setting.referral.copied')
									: t('setting.referral.copyButton')}
							</Button>
							<p
								dir="ltr"
								className="flex-1 min-w-0 font-mono text-xl font-bold tracking-widest text-start truncate text-fg-strong"
							>
								{code}
							</p>
						</div>
						<p className="text-xs font-light leading-relaxed text-fg-muted">
							{t('setting.referral.shareHint')}
						</p>
					</>
				)}
			</div>
		</section>
	)
}
