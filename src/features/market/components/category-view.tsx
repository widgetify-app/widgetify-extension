import { useState } from 'react'
import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import { Button, Chip, EmptyState, Modal, TabNavigation, Tile } from '@/components/ui'
import { Icon } from '@/icons'
import { CATEGORY_COPY, CUSTOM_TAB_TITLE_PRICE } from '../constants'
import { useApplyItem } from '../hooks/use-apply-item'
import { useCustomBrowserTitle } from '../hooks/use-custom-browser-title'
import { useDeleteCustomTitle } from '../hooks/use-delete-custom-title'
import { useItemState } from '../hooks/use-item-state'
import { useStoreItems } from '../hooks/use-store-items'
import type { CategoryType, ItemState, StoreItem } from '../types'
import { faNumber, inventoryItemToStoreItem, sortByState } from '../utils/store-item'
import { CategoryHeader } from './category-header'
import { CustomTitleCard } from './custom-title-card'
import { TabTitlePreview } from './previews/tab-title-preview'
import { CoinAmount } from './store-item/coin-amount'
import { ItemStateTag } from './store-item/item-state-tag'
import { StoreItemTile } from './store-item/store-item-tile'
import { TileGrid, TileSkeletons } from './tile-grid'

type Ownership = 'all' | 'buyable' | 'mine'
type PetKind = 'PET' | 'PET_BACKGROUND'

const OWNERSHIP_STATES: Record<Ownership, ItemState[]> = {
	all: ['locked', 'free', 'owned', 'active'],
	buyable: ['locked', 'free'],
	mine: ['owned', 'active'],
}

const PET_KINDS: { id: PetKind; label: string }[] = [
	{ id: 'PET', label: t('market.category.petsTab') },
	{ id: 'PET_BACKGROUND', label: t('market.category.environmentsTab') },
]

interface CategoryViewProps {
	type: CategoryType
	defaultPetKind: PetKind
	selectedId: string | null
	onOpen: (item: StoreItem) => void
}

export function CategoryView({
	type,
	defaultPetKind,
	selectedId,
	onOpen,
}: CategoryViewProps) {
	const { items, isLoading, isError, refetch } = useStoreItems()
	const stateOf = useItemState()
	const apply = useApplyItem()
	const deleteCustomTitle = useDeleteCustomTitle()
	const { ownedTitles } = useCustomBrowserTitle()
	const [ownership, setOwnership] = useState<Ownership>('all')
	const [petKind, setPetKind] = useState<PetKind>(defaultPetKind)
	const [customTitleOpen, setCustomTitleOpen] = useState(false)
	const copy = CATEGORY_COPY[type]

	const shownType = type === 'PET' ? petKind : type
	const source = items.filter((item) => item.type === shownType)
	const customItems: StoreItem[] =
		type === 'BROWSER_TITLE'
			? ownedTitles.map((item) => inventoryItemToStoreItem(item, 'BROWSER_TITLE'))
			: []
	const customIds = new Set(customItems.map((item) => item.id))
	const regularSource = source.filter((item) => !customIds.has(item.id))

	const showsCreateTile = (filter: Ownership) =>
		type === 'BROWSER_TITLE' && (filter === 'all' || filter === 'buyable')
	const visibleCustomItems =
		type === 'BROWSER_TITLE' && ownership !== 'buyable'
			? sortByState(customItems, stateOf)
			: []
	const countOf = (filter: Ownership) => {
		const regularCount = regularSource.filter((item) =>
			OWNERSHIP_STATES[filter].includes(stateOf(item))
		).length
		const customCount =
			type === 'BROWSER_TITLE' && filter !== 'buyable' ? customItems.length : 0
		const createCount = showsCreateTile(filter) ? 1 : 0
		return regularCount + customCount + createCount
	}
	const visible = sortByState(
		regularSource.filter((item) =>
			OWNERSHIP_STATES[ownership].includes(stateOf(item))
		),
		stateOf
	)
	const showCreateTile = showsCreateTile(ownership)
	const hasAnyTile =
		visible.length > 0 || visibleCustomItems.length > 0 || showCreateTile

	const openCustomTitle = () => {
		Analytics.event('custom_tab_title_store_opened')
		setCustomTitleOpen(true)
	}

	const filterChip = (filter: Ownership, label: string) => (
		<Chip
			size="sm"
			selected={ownership === filter}
			onClick={() => setOwnership(filter)}
		>
			{label}
			<span className="opacity-60 ms-1 tabular-nums">
				{faNumber(countOf(filter))}
			</span>
		</Chip>
	)

	return (
		<>
			<CategoryHeader title={copy.title} description={copy.description}>
				<div className="flex flex-wrap items-center gap-2">
					{type === 'PET' && (
						<TabNavigation
							tabs={PET_KINDS}
							activeTab={petKind}
							onTabClick={setPetKind}
							tabMode="simple"
							size="sm"
							className="w-44 me-2"
						/>
					)}
					{filterChip('all', t('market.category.allFilter'))}
					{filterChip('buyable', t('market.category.buyableFilter'))}
					{filterChip('mine', t('market.category.ownedFilter'))}
				</div>
			</CategoryHeader>

			{isError ? (
				<EmptyState
					icon="shoppingBag"
					title={t('market.category.loadErrorTitle')}
					description={t('market.category.loadErrorHint')}
					action={
						<Button size="sm" onClick={() => refetch()}>
							{t('market.category.retry')}
						</Button>
					}
				/>
			) : isLoading ? (
				<TileSkeletons count={6} wide={copy.wide} />
			) : !hasAnyTile ? (
				<EmptyCategory
					ownership={ownership}
					onShowAll={() => setOwnership('all')}
				/>
			) : (
				<TileGrid wide={copy.wide}>
					{showCreateTile && (
						<Tile
							media={
								<TabTitlePreview
									title={t('setting.appearance.customTitlePlaceholder')}
								/>
							}
							aspect="short"
							title={t('setting.appearance.customTitleLabel')}
							selected={customTitleOpen}
							meta={<CoinAmount amount={CUSTOM_TAB_TITLE_PRICE} />}
							overlay={
								<span className="absolute z-10 grid rounded-lg top-2 start-2 size-6 place-items-center bg-scrim text-image-fg backdrop-glass">
									<Icon name="plus" size={12} />
								</span>
							}
							onClick={openCustomTitle}
						/>
					)}
					{visibleCustomItems.map((item) => {
						const state = stateOf(item)
						return (
							<Tile
								key={item.id}
								media={<TabTitlePreview title={item.value} />}
								aspect="short"
								title={item.value}
								selected={state === 'active'}
								meta={
									<ItemStateTag
										state={state}
										price={CUSTOM_TAB_TITLE_PRICE}
									/>
								}
								alwaysShowActions
								actions={
									<button
										type="button"
										aria-label={t(
											'setting.appearance.customTitleDeleteAria',
											{ p0: item.value }
										)}
										onClick={(e) => {
											e.stopPropagation()
											void deleteCustomTitle(item)
										}}
										className="grid rounded-lg cursor-pointer size-6 place-items-center bg-scrim text-image-fg hover:bg-danger hover:text-on-danger transition-ui focus-visible:focus-ring"
									>
										<Icon name="trash" size={12} />
									</button>
								}
								onClick={() => void apply(item)}
							/>
						)
					})}
					{visible.map((item) => (
						<StoreItemTile
							key={item.id}
							item={item}
							state={stateOf(item)}
							selected={selectedId === item.id}
							onOpen={() => onOpen(item)}
						/>
					))}
				</TileGrid>
			)}

			<Modal
				isOpen={customTitleOpen}
				onClose={() => setCustomTitleOpen(false)}
				title={t('setting.appearance.customTitleLabel')}
				size="sm"
				closeLabel={t('ui.common.close')}
			>
				<p className="mb-3 text-xs text-fg-muted">
					{t('setting.appearance.customTitleHint', {
						p0: faNumber(CUSTOM_TAB_TITLE_PRICE),
					})}
				</p>
				<CustomTitleCard hideHint onSaved={() => setCustomTitleOpen(false)} />
			</Modal>
		</>
	)
}

function EmptyCategory({
	ownership,
	onShowAll,
}: {
	ownership: Ownership
	onShowAll: () => void
}) {
	if (ownership === 'all') {
		return <EmptyState icon="shoppingBag" title={t('market.category.emptyTitle')} />
	}
	return (
		<EmptyState
			icon="shoppingBag"
			title={
				ownership === 'mine'
					? t('market.category.emptyOwnedTitle')
					: t('market.category.allOwnedTitle')
			}
			description={
				ownership === 'mine'
					? t('market.category.emptyOwnedHint')
					: t('market.category.emptyBuyableHint')
			}
			action={
				<Button size="sm" onClick={onShowAll}>
					{t('market.category.showAll')}
				</Button>
			}
		/>
	)
}
