import { twMerge } from 'tailwind-merge'
import type { ReactNode } from 'react'
import { Portal } from '../portal/portal'
import { useDropdown } from './use-dropdown'
import { isAnchorInViewport } from '../utils/anchored-position'
import { useState, useLayoutEffect, useRef } from 'react'
import { Motion, Presence } from '@/common/motion'

export interface DropdownOption {
	id: string
	label: ReactNode
	value?: any
	onClick?: () => void
	disabled?: boolean
}

interface DropdownProps {
	trigger: ReactNode
	options?: DropdownOption[]
	children?: ReactNode
	className?: string
	dropdownClassName?: string
	position?: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'bottom-center'
	width?: 'auto' | 'full' | string
	maxHeight?: string
	offset?: number
	onOptionSelect?: (option: DropdownOption) => void
	disabled?: boolean
	id?: string
	placeholder?: string
	onClose?: () => void
}

export function Dropdown({
	trigger,
	options = [],
	children,
	className = '',
	dropdownClassName = '',
	position = 'bottom-left',
	width = 'auto',
	maxHeight = '300px',
	offset = 4,
	onOptionSelect,
	disabled = false,
	placeholder,
	id,
	onClose,
}: DropdownProps) {
	const { isOpen, toggle, close, dropdownRef, dropdownContentRef } = useDropdown()
	const [isReady, setIsReady] = useState(false)
	const [dropdownPosition, setDropdownPosition] = useState({ top: '0px', left: '0px' })
	const positionCalculatedRef = useRef(false)

	const handleOptionClick = (option: DropdownOption) => {
		if (option.disabled) return
		option.onClick?.()
		onOptionSelect?.(option)
		if (!option.value || option.value !== 'keep-open') {
			close()
		}
	}

	const onCloseRef = useRef(onClose)
	onCloseRef.current = onClose

	useLayoutEffect(() => {
		if (!isOpen) {
			setIsReady(false)
			positionCalculatedRef.current = false
			onCloseRef.current?.()
		}
	}, [isOpen])

	useLayoutEffect(() => {
		if (!isOpen || !dropdownRef.current || !dropdownContentRef.current) {
			return
		}

		if (positionCalculatedRef.current) return

		const calculatePosition = () => {
			const triggerEl = dropdownRef.current
			const contentEl = dropdownContentRef.current
			if (!triggerEl || !contentEl) return

			const triggerRect = triggerEl.getBoundingClientRect()
			const contentRect = contentEl.getBoundingClientRect()
			const viewportWidth = window.innerWidth
			const viewportHeight = window.innerHeight

			if (
				!isAnchorInViewport(triggerRect, {
					width: viewportWidth,
					height: viewportHeight,
				})
			) {
				close()
				return
			}

			let dropdownWidth =
				width === 'auto'
					? Math.min(contentRect.width || 250, viewportWidth - 32)
					: width === 'full'
						? Math.min(400, viewportWidth - 32)
						: parseInt(width as string, 10) || 250

			const dropdownHeight = contentRect.height || parseInt(maxHeight, 10) || 300

			let top: number, left: number

			switch (position) {
				case 'bottom-left':
				case 'top-left':
					left = triggerRect.left
					break
				case 'bottom-right':
				case 'top-right':
					left = triggerRect.right - dropdownWidth
					break
				case 'bottom-center':
					left = triggerRect.left + triggerRect.width / 2 - dropdownWidth / 2
					break
				default:
					left = triggerRect.left
			}

			if (position.startsWith('bottom')) {
				top = triggerRect.bottom + offset
				if (top + dropdownHeight > viewportHeight - 16) {
					top = triggerRect.top - dropdownHeight - offset
				}
			} else {
				top = triggerRect.top - dropdownHeight - offset
				if (top < 16) {
					top = triggerRect.bottom + offset
				}
			}

			const padding = 16
			left = Math.max(
				padding,
				Math.min(left, viewportWidth - dropdownWidth - padding)
			)
			top = Math.max(
				padding,
				Math.min(top, viewportHeight - dropdownHeight - padding)
			)

			setDropdownPosition({
				top: `${Math.max(0, top)}px`,
				left: `${Math.max(0, left)}px`,
			})

			positionCalculatedRef.current = true
			setIsReady(true)
		}

		const rafId = requestAnimationFrame(() => {
			calculatePosition()
		})

		const handleUpdate = () => {
			positionCalculatedRef.current = false
			requestAnimationFrame(calculatePosition)
		}

		window.addEventListener('resize', handleUpdate)
		window.addEventListener('scroll', handleUpdate, true)

		const resizeObserver = new ResizeObserver(() => {
			positionCalculatedRef.current = false
			requestAnimationFrame(calculatePosition)
		})

		let element: HTMLElement | null = dropdownRef.current
		while (element) {
			resizeObserver.observe(element)
			element = element.parentElement
		}
		if (dropdownContentRef.current) {
			resizeObserver.observe(dropdownContentRef.current)
		}

		return () => {
			cancelAnimationFrame(rafId)
			window.removeEventListener('resize', handleUpdate)
			window.removeEventListener('scroll', handleUpdate, true)
			resizeObserver.disconnect()
		}
	}, [isOpen, position, width, maxHeight, offset])

	const dropdownContent = children || (
		<>
			{options.length === 0 && placeholder && (
				<div className="px-3 py-2 text-sm italic text-fg-muted">
					{placeholder}
				</div>
			)}
			{options.map((option) => (
				<button
					type="button"
					key={option.id}
					onClick={() => handleOptionClick(option)}
					disabled={option.disabled}
					className="w-full px-3 py-2 text-sm text-start transition-ui hover:bg-brand-fill hover:text-brand disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-fg-muted focus-visible:focus-ring focus-visible:bg-brand-fill focus-visible:text-brand"
				>
					{option.label}
				</button>
			))}
		</>
	)

	return (
		<div ref={dropdownRef} className={twMerge('relative inline-block', className)}>
			<div
				inert={disabled}
				onClick={disabled ? undefined : toggle}
				onKeyDown={
					disabled
						? undefined
						: (event) => {
								if (event.key === 'ArrowDown' && !isOpen) {
									event.preventDefault()
									toggle()
								}
							}
				}
				className={
					disabled
						? 'cursor-not-allowed opacity-50 pointer-events-none'
						: 'cursor-pointer'
				}
			>
				{trigger}
			</div>

			<Presence>
				{isOpen && !disabled && (
					<Portal
						topLayer
						key="dropdown-layer"
						id={id}
						style={{ zIndex: 'var(--z-dropdown)' }}
					>
						<Motion.div
							ref={dropdownContentRef}
							className={`fixed shadow-xl overflow-hidden rounded-2xl border border-line bg-glass-modal ${isReady ? 'pointer-events-auto' : 'pointer-events-none'} ${dropdownClassName}`}
							initial={{ opacity: 0, scale: 0.95 }}
							animate={{
								opacity: isReady ? 1 : 0,
								scale: isReady ? 1 : 0.95,
							}}
							exit={{ opacity: 0, scale: 0.95 }}
							transition={{ duration: 0.15, ease: 'easeOut' }}
							style={{
								maxHeight,
								width:
									width === 'auto'
										? 'auto'
										: width === 'full'
											? '100%'
											: width,
								minWidth: width === 'auto' ? '150px' : undefined,
								top: dropdownPosition.top,
								left: dropdownPosition.left,
								visibility: isReady ? 'visible' : 'hidden',
								zIndex: 'var(--z-dropdown)',
							}}
						>
							<div
								className="overflow-y-auto overscroll-contain scrollbar-none"
								style={{ maxHeight }}
							>
								{dropdownContent}
							</div>
						</Motion.div>
					</Portal>
				)}
			</Presence>
		</div>
	)
}
