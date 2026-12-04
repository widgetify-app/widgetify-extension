import { type KeyboardEvent, useRef } from 'react'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { formatCount } from '../utils/reward-text'
import { GIFT_TABS, type GiftTab, nextTabIndex } from '../utils/gift-tabs'

const LABELS: Record<GiftTab, (count: string) => string> = {
	available: (count) => t('gifts.tabs.available', { count }),
	claimed: (count) => t('gifts.tabs.claimed', { count }),
	unavailable: (count) => t('gifts.tabs.unavailable', { count }),
}

interface GiftTabListProps {
	tab: GiftTab
	counts: Record<GiftTab, number>
	idPrefix: string
	onChange: (tab: GiftTab) => void
}

export function GiftTabList({ tab, counts, idPrefix, onChange }: GiftTabListProps) {
	const buttons = useRef<Array<HTMLButtonElement | null>>([])

	const move = (event: KeyboardEvent, index: number) => {
		const target = nextTabIndex(event.key, index, GIFT_TABS.length)

		if (target === null) return

		event.preventDefault()
		onChange(GIFT_TABS[target])
		buttons.current[target]?.focus()
	}

	return (
		<div
			role="tablist"
			aria-label={t('gifts.tabs.label')}
			className="flex flex-none gap-1.5 mt-4 min-[1056px]:gap-2.5"
		>
			{GIFT_TABS.map((entry, index) => {
				const selected = entry === tab

				return (
					<button
						key={entry}
						ref={(element) => {
							buttons.current[index] = element
						}}
						type="button"
						role="tab"
						id={`${idPrefix}-tab-${entry}`}
						aria-selected={selected}
						aria-controls={`${idPrefix}-panel`}
						tabIndex={selected ? 0 : -1}
						onClick={() => onChange(entry)}
						onKeyDown={(event) => move(event, index)}
						className={cn(
							'h-10 flex-1 cursor-pointer whitespace-nowrap rounded-xl border text-xs font-bold transition-ui focus-visible:focus-ring min-[1056px]:h-11 min-[1056px]:text-sm',
							selected
								? 'border-transparent bg-brand text-on-brand'
								: 'border-line bg-fill text-fg hover:bg-fill-2'
						)}
					>
						{LABELS[entry](formatCount(counts[entry]))}
					</button>
				)
			})}
		</div>
	)
}
