import { Motion as motion } from '@/common/motion'

const OUTLINE = 'M0 1 C8.5 1 10.9 5.6 14 12.5 Q17 19.4 20 12.5 C23.1 5.6 25.5 1 34 1'
const FILL = 'M0 0 H34 V1 C25.5 1 23.1 5.6 20 12.5 Q17 19.4 14 12.5 C10.9 5.6 8.5 1 0 1 Z'

const TAIL_WIDTH = 34

export function BubbleTail({ fromStart }: { fromStart: number }) {
	return (
		<motion.div
			aria-hidden="true"
			initial={false}
			animate={{ right: fromStart - TAIL_WIDTH / 2 }}
			transition={{ type: 'spring', stiffness: 420, damping: 36 }}
			className="absolute pointer-events-none"
			style={{ top: 'calc(100% - 1px)', width: TAIL_WIDTH, height: 20 }}
		>
			<div
				className="absolute inset-0 bg-glass-modal"
				style={{ clipPath: `path('${FILL}')` }}
			/>
			<svg
				aria-hidden="true"
				width={TAIL_WIDTH}
				height={20}
				viewBox="0 0 34 20"
				fill="none"
				className="absolute inset-0 bubble-tail-stroke"
				strokeWidth={1}
			>
				<path d={OUTLINE} />
			</svg>
		</motion.div>
	)
}
