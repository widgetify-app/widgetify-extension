import Analytics from '@/analytics'
import { t } from '@/common/i18n'
import {
	Button,
	Chip,
	EmptyState,
	ScrollRow,
	TabNavigation,
	TextInput,
} from '@/components/ui'
import { useWallpaperContext } from '@/context/wallpaper.context'
import { useInfiniteScroll } from '@/hooks/use-infinite-scroll'
import { Icon } from '@/icons'
import {
	useGetWallpaperCategories,
	useGetWallpapersInfiniteQuery,
} from '@/services/wallpapers/get-wallpaper-categories.hook'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { useWallpaperFavourites } from '../hooks/use-wallpaper-favourites'
import { useItemState } from '../hooks/use-item-state'
import { useStoreTryOn } from '../store-try-on.context'
import type { StoreItem, WallpaperAccess, WallpaperKind } from '../types'
import {
	faNumber,
	matchesWallpaperFilter,
	wallpaperToStoreItem,
} from '../utils/store-item'
import {
	isFavourite,
	matchesWallpaperSearch,
	normalizeSearchText,
} from '../utils/wallpaper-browser'
import { WallpaperTile } from './store-item/wallpaper-tile'
import { TileGrid, TileSkeletons } from './tile-grid'

const PAGE_SIZE = 18

type WallpaperTab = WallpaperAccess | 'favourites'

const ACCESS_TABS: { id: WallpaperTab; label: string }[] = [
	{ id: 'all', label: t('market.category.allFilter') },
	{ id: 'free', label: t('market.itemState.free') },
	{ id: 'coin', label: t('market.wallpaperBrowser.coinFilter') },
	{ id: 'mine', label: t('market.wallpaperBrowser.ownedFilter') },
	{ id: 'favourites', label: t('market.wallpaperBrowser.favoritesTab') },
]

const KIND_TABS: { id: WallpaperKind; label: string }[] = [
	{ id: 'all', label: t('market.category.allFilter') },
	{ id: 'image', label: t('market.wallpaperBrowser.staticFilter') },
	{ id: 'animated', label: t('market.wallpaperTile.animatedBadge') },
]

interface WallpaperBrowserProps {
	selectedId: string | null
	onPick: (item: StoreItem) => void
	defaultAccess?: WallpaperAccess
	leading?: ReactNode
}

export function WallpaperBrowser({
	selectedId,
	onPick,
	defaultAccess = 'all',
	leading,
}: WallpaperBrowserProps) {
	const { data: folders } = useGetWallpaperCategories()
	const { syncWithFetchedWallpapers } = useWallpaperContext()
	const stateOf = useItemState()
	const { tryOn } = useStoreTryOn()
	const { favourites, toggleFavourite } = useWallpaperFavourites()
	const [folderId, setFolderId] = useState<string | null>(null)
	const [access, setAccess] = useState<WallpaperTab>(defaultAccess)
	const [kind, setKind] = useState<WallpaperKind>('all')
	const [searchText, setSearchText] = useState('')
	const [query, setQuery] = useState('')

	const {
		data,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
		isLoading,
		isError,
		refetch,
	} = useGetWallpapersInfiniteQuery(
		{ categoryId: folderId ?? undefined, limit: PAGE_SIZE },
		true
	)

	const { loadMoreRef } = useInfiniteScroll({
		hasNextPage: hasNextPage ?? false,
		isFetchingNextPage,
		fetchNextPage,
	})

	const wallpapers = useMemo(
		() => data?.pages.flatMap((page) => page.wallpapers) ?? [],
		[data]
	)

	useEffect(() => {
		if (wallpapers.length) syncWithFetchedWallpapers(wallpapers)
	}, [wallpapers])

	useEffect(() => {
		const timer = setTimeout(() => setQuery(searchText), 150)
		return () => clearTimeout(timer)
	}, [searchText])

	const normalizedQuery = normalizeSearchText(query)
	const favouritesOnly = access === 'favourites'
	const filtering = normalizedQuery.length > 0 || favouritesOnly

	useEffect(() => {
		if (normalizedQuery) Analytics.event('wallpaper_searched')
	}, [normalizedQuery])

	useEffect(() => {
		if (!filtering || !hasNextPage || isFetchingNextPage || isFetchNextPageError)
			return

		void fetchNextPage()
	}, [filtering, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

	const visible = wallpapers
		.filter((wallpaper) =>
			matchesWallpaperFilter(wallpaper, favouritesOnly ? 'all' : access, kind)
		)
		.filter((wallpaper) => matchesWallpaperSearch(wallpaper, query))
		.filter((wallpaper) => !favouritesOnly || isFavourite(favourites, wallpaper.id))
		.map(wallpaperToStoreItem)

	const changeAccess = (next: WallpaperTab) => {
		if (next === 'favourites' || access === 'favourites') {
			Analytics.event('wallpaper_favourites_filter_toggled', {
				enabled: next === 'favourites',
			})
		}
		setAccess(next)
	}

	const clearSearch = () => {
		setSearchText('')
		setQuery('')
	}

	const clearFilters = () => {
		setFolderId(null)
		setAccess('all')
		setKind('all')
	}

	const searchingAll = filtering && Boolean(hasNextPage)

	return (
		<div className="flex flex-col gap-3">
			<ScrollRow>
				<Chip
					size="sm"
					selected={folderId === null}
					onClick={() => setFolderId(null)}
					className="shrink-0"
				>
					{t('market.category.allFilter')}
				</Chip>
				{folders.categories.map((folder) => (
					<Chip
						key={folder.id}
						size="sm"
						selected={folderId === folder.id}
						onClick={() => setFolderId(folder.id)}
						className="gap-1.5 shrink-0"
					>
						{folder.name}
						{folder.hasNewContent && (
							<span
								role="img"
								aria-label={t('market.nav.newBadge')}
								className="rounded-full size-1.5 bg-danger"
							/>
						)}
					</Chip>
				))}
			</ScrollRow>

			<div className="relative">
				<Icon
					name="search"
					size={14}
					className="absolute -translate-y-1/2 pointer-events-none text-fg-faint start-3 top-1/2"
				/>
				<TextInput
					size="sm"
					name="wallpaper-search"
					value={searchText}
					onChange={setSearchText}
					placeholder={t('market.wallpaperBrowser.searchPlaceholder')}
					aria-label={t('market.wallpaperBrowser.searchAria')}
					className="ps-9 pe-9"
				/>
				{searchText && (
					<button
						type="button"
						onClick={clearSearch}
						aria-label={t('market.wallpaperBrowser.clearSearchAria')}
						className="absolute grid -translate-y-1/2 rounded-lg cursor-pointer size-6 end-1.5 top-1/2 place-items-center text-fg-faint hover:text-fg focus-visible:focus-ring"
					>
						<Icon name="close" size={12} />
					</button>
				)}
			</div>

			<div className="flex flex-wrap items-center justify-between gap-2">
				<TabNavigation
					tabs={ACCESS_TABS}
					activeTab={access}
					onTabClick={changeAccess}
					tabMode="simple"
					size="sm"
					className="w-96"
				/>
				<TabNavigation
					tabs={KIND_TABS}
					activeTab={kind}
					onTabClick={setKind}
					tabMode="simple"
					size="sm"
					className="w-48"
				/>
			</div>

			{searchingAll && (
				<p role="status" className="text-2xs text-fg-faint">
					{t('market.wallpaperBrowser.searchingAllHint')}
				</p>
			)}

			{isError ? (
				<EmptyState
					icon="image"
					title={t('market.wallpaperBrowser.loadErrorTitle')}
					description={t('market.category.loadErrorHint')}
					action={
						<Button size="sm" onClick={() => refetch()}>
							{t('market.category.retry')}
						</Button>
					}
				/>
			) : isLoading ? (
				<TileSkeletons count={6} />
			) : (
				<>
					{(leading || visible.length > 0) && (
						<TileGrid>
							{leading}
							{visible.map((item) => (
								<WallpaperTile
									key={item.id}
									item={item}
									state={stateOf(item)}
									selected={selectedId === item.id}
									onPick={() => onPick(item)}
									onTry={() => tryOn(item)}
									favourite={isFavourite(favourites, item.id)}
									onToggleFavourite={() => toggleFavourite(item.id)}
								/>
							))}
						</TileGrid>
					)}
					{visible.length === 0 && !hasNextPage && normalizedQuery ? (
						<EmptyState
							icon="search"
							title={t('market.wallpaperBrowser.noResultsTitle')}
							description={t('market.wallpaperBrowser.noResultsHint')}
							action={
								<Button size="sm" onClick={clearSearch}>
									{t('market.wallpaperBrowser.clearFilters')}
								</Button>
							}
						/>
					) : visible.length === 0 && !hasNextPage && favouritesOnly ? (
						<EmptyState
							icon="outlineHeart"
							title={t('market.wallpaperBrowser.favoritesEmptyTitle')}
							description={t('market.wallpaperBrowser.favoritesEmptyHint')}
							action={
								<Button size="sm" onClick={() => changeAccess('all')}>
									{t('market.wallpaperBrowser.clearFilters')}
								</Button>
							}
						/>
					) : visible.length === 0 && !hasNextPage ? (
						<EmptyState
							icon="image"
							title={t('market.wallpaperBrowser.emptyFilteredTitle')}
							description={t('market.wallpaperBrowser.emptyFilteredHint')}
							action={
								<Button size="sm" onClick={clearFilters}>
									{t('market.wallpaperBrowser.clearFilters')}
								</Button>
							}
						/>
					) : null}
				</>
			)}

			{hasNextPage && (
				<div ref={loadMoreRef}>
					<TileSkeletons count={3} />
				</div>
			)}

			{visible.length > 0 && (
				<p className="text-2xs text-fg-faint">
					{t('market.wallpaperBrowser.viewLabel')} {faNumber(visible.length)}{' '}
					{t('market.wallpaperBrowser.wallpaperLabel')}
				</p>
			)}
		</div>
	)
}
