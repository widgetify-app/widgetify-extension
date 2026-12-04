import { Motion as motion } from '@/common/motion'

const OUTLINE = 'M0 1 C7 1 9 4.6 11.5 10.3 Q14 16 16.5 10.3 C19 4.6 21 1 28 1'
const FILL = 'M0 0 H28 V1 C21 1 19 4.6 16.5 10.3 Q14 16 11.5 10.3 C9 4.6 7 1 0 1 Z'

const TAIL_WIDTH = 28
const TAIL_HEIGHT = 16

export function BubbleTail({ fromStart }: { fromStart: number }) {
	return (
		<motion.div
			aria-hidden="true"
			initial={false}
			animate={{ right: fromStart - TAIL_WIDTH / 2 }}
			transition={{ type: 'spring', stiffness: 420, damping: 36 }}
			className="absolute pointer-events-none"
			style={{ top: 'calc(100% - 1px)', width: TAIL_WIDTH, height: TAIL_HEIGHT }}
		>
			<div
				className="absolute inset-0 bg-glass-modal"
				style={{ clipPath: `path('${FILL}')` }}
			/>
			<svg
				aria-hidden="true"
				width={TAIL_WIDTH}
				height={TAIL_HEIGHT}
				viewBox="0 0 28 16"
				fill="none"
				className="absolute inset-0 bubble-tail-stroke"
				strokeWidth={1}
			>
				<path d={OUTLINE} />
			</svg>
		</motion.div>
	)
}
