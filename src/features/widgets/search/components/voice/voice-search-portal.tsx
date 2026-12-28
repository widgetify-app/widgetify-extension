import { useEffect, useState } from 'react'
import { t } from '@/common/i18n'
import { Dropdown, Portal } from '@/components/ui'
import { Icon } from '@/icons'
import { useVoiceSearch, type VoiceSearchError } from '../../hooks/use-voice-search'

interface VoiceSearchPortalProps {
	onClose: () => void
	onSearch: (query: string) => void
	portalStyles?: React.CSSProperties
	portalRef: React.RefObject<HTMLDivElement | null>
}

type Language = 'fa-IR' | 'en-US'

const languages = [
	{ code: 'fa-IR' as Language, name: t('widgets.search.voice.lang.fa') },
	{ code: 'en-US' as Language, name: 'English' },
]

const ERROR_MESSAGES: Record<Exclude<VoiceSearchError, null>, string> = {
	'permission-denied': t('widgets.search.voice.micDenied'),
	unsupported: t('widgets.search.voice.unsupported'),
	failed: t('widgets.search.voice.failed'),
}

export function VoiceSearchPortal({
	onClose,
	onSearch,
	portalStyles,
	portalRef,
}: VoiceSearchPortalProps) {
	const [selectedLanguage, setSelectedLanguage] = useState<Language>('fa-IR')

	const { isListening, currentTranscript, error, startVoiceSearch, stopVoiceSearch } =
		useVoiceSearch((result) => {
			if (result.trim()) {
				onSearch(result)
				onClose()
			}
		}, selectedLanguage)

	useEffect(() => {
		startVoiceSearch()
		return () => stopVoiceSearch()
	}, [selectedLanguage])

	return (
		<Portal>
			<div
				ref={portalRef}
				style={portalStyles}
				role="dialog"
				aria-label={t('widgets.search.voice.aria')}
				className="z-20 p-5 overflow-hidden shadow-xl -mt-26 bg-glass-surface-2 rounded-2xl"
			>
				<div className="flex items-center justify-between px-1 mb-6">
					<div className="flex items-center gap-2">
						<span className="text-sm font-medium text-fg">
							{t('widgets.search.voice.aria')}
						</span>
						<div aria-hidden="true" className="flex items-end h-3 gap-1 mb-1">
							{[...Array(4)].map((_, i) => (
								<div
									key={i}
									className={`w-1 bg-brand rounded-full ${isListening ? 'animate-bounce h-3' : 'h-1'}`}
									style={{ animationDelay: `${i * 0.1}s` }}
								/>
							))}
						</div>
					</div>
					<button
						type="button"
						onClick={onClose}
						aria-label={t('widgets.search.voice.close')}
						className="p-2 rounded-full cursor-pointer transition-ui hover:bg-fill-2 text-fg-muted focus-visible:focus-ring"
					>
						<Icon name="close" size={20} aria-hidden="true" />
					</button>
				</div>

				<div className="flex flex-col items-center gap-6 py-2">
					<div className="w-full min-h-[60px] flex items-center justify-center px-4">
						{error ? (
							<p
								role="alert"
								className="flex items-start gap-2 text-sm leading-relaxed text-center text-danger"
							>
								<Icon
									name="alert"
									size={16}
									className="mt-0.5 shrink-0"
									aria-hidden="true"
								/>
								<span>{ERROR_MESSAGES[error]}</span>
							</p>
						) : (
							<p
								aria-live="polite"
								className={`text-xl text-center leading-relaxed ${currentTranscript ? 'text-fg-strong font-bold' : 'text-fg-strong font-medium'}`}
							>
								{currentTranscript ||
									(selectedLanguage === 'fa-IR'
										? t('widgets.search.voice.listening')
										: 'Listening...')}
							</p>
						)}
					</div>

					<div className="flex items-center justify-between w-full pt-4 mt-4 border-t border-line">
						<Dropdown
							position="top-right"
							width="120px"
							dropdownClassName="text-xs font-bold"
							trigger={
								<button
									type="button"
									className="flex cursor-pointer items-center gap-2 px-3 py-1.5 hover:bg-fill-2 rounded-xl transition-ui text-xs font-bold text-fg-muted focus-visible:focus-ring"
								>
									<Icon name="settings" size={14} aria-hidden="true" />
									{
										languages.find((l) => l.code === selectedLanguage)
											?.name
									}
								</button>
							}
							options={languages.map((lang) => ({
								id: lang.code,
								label: lang.name,
							}))}
							onOptionSelect={(option) =>
								setSelectedLanguage(option.id as Language)
							}
						/>

						<button
							type="button"
							onClick={() =>
								isListening ? stopVoiceSearch() : startVoiceSearch()
							}
							aria-label={
								isListening
									? t('widgets.search.voice.stop')
									: t('widgets.search.voice.start')
							}
							className={`w-12 h-12 cursor-pointer flex items-center justify-center rounded-full transition-ui focus-visible:focus-ring ${isListening ? 'bg-danger text-on-danger shadow-lg shadow-danger-fill-2' : 'bg-brand text-on-brand shadow-lg shadow-brand-fill-2'}`}
						>
							<Icon
								name="mic"
								size={24}
								aria-hidden="true"
								className={isListening ? 'animate-pulse' : ''}
							/>
						</button>
					</div>
				</div>
			</div>
		</Portal>
	)
}
