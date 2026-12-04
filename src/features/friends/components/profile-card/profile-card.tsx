import { getCurrentDate } from '@/common/utils/date-events'
import { useGeneralSetting } from '@/context/general-setting.context'
import { t } from '@/common/i18n'
import { cn } from '@/common/utils/cn'
import { AvatarComponent, Button, Tooltip, VipBadge } from '@/components/ui'
import { Icon, type IconName } from '@/icons'
import { type FriendCard, useGetFriendCard } from '@/services/friends/friend-service.hook'
import {
	birthdayParts,
	friendsSincePeriod,
	memberSinceYear,
	mutualSummary,
} from '../../utils/profile-card'
import { MoodBadge } from '../mood-badge'
import { ProfileCardActions, ProfileCardMenu } from './profile-card-actions'
import { nowDate } from '@/common/utils/trusted-time'

export interface FriendLookTarget {
	username: string
	name: string
}

interface ProfileCardProps {
	username: string
	onOpenLook: (target: FriendLookTarget) => void
}

export function ProfileCard({ username, onOpenLook }: ProfileCardProps) {
	const { data, isLoading, isError, refetch } = useGetFriendCard(username, true)

	if (isLoading) return <ProfileCardSkeleton />

	if (isError || !data) {
		return (
			<div className="flex flex-col items-center gap-2 px-4 py-6 text-sm text-fg-muted">
				<p>{t('friends.card.loadFailed')}</p>
				<Button size="xs" rounded="lg" onClick={() => refetch()}>
					{t('friends.card.retry')}
				</Button>
			</div>
		)
	}

	return <ProfileCardView card={data} onOpenLook={onOpenLook} />
}

function ProfileCardSkeleton() {
	return (
		<div className="flex flex-col" aria-busy="true">
			<div className="h-21 bg-brand-fill" />
			<div className="px-4 -mt-9">
				<div className="border-4 rounded-full size-16 border-surface skeleton" />
			</div>
			<div className="flex flex-col gap-3 px-4 pt-2.5 pb-4">
				<div className="space-y-1.5">
					<div className="w-32 h-4 rounded-sm skeleton" />
					<div className="w-20 h-3 rounded-sm skeleton" />
				</div>
				<div className="flex gap-1.5">
					<div className="w-20 h-5 rounded-full skeleton" />
					<div className="w-16 h-5 rounded-full skeleton" />
				</div>
				<div className="flex items-center gap-2">
					<div className="rounded-full size-6 skeleton" />
					<div className="w-40 h-3 rounded-sm skeleton" />
				</div>
				<div className="h-16 rounded-xl skeleton" />
			</div>
		</div>
	)
}

function ProfileCardView({
	card,
	onOpenLook,
}: {
	card: FriendCard
	onOpenLook: (target: FriendLookTarget) => void
}) {
	const { user, about, mutual, friend } = card
	const status = friend?.status ?? null
	const sharedInterests = about.interests.filter((interest) => interest.shared)

	return (
		<article
			aria-label={t('friends.card.aria', { name: user.name })}
			className="flex flex-col"
		>
			<div className="relative h-21 bg-brand-fill">
				<div className="absolute flex gap-1.5 top-2 end-2">
					{friend && (
						<Tooltip content={t('friends.card.look')}>
							<button
								type="button"
								aria-label={t('friends.card.look')}
								onClick={() =>
									onOpenLook({
										username: user.username,
										name: user.name,
									})
								}
								className="grid rounded-full cursor-pointer size-8 place-items-center bg-scrim-soft text-image-fg transition-ui hover:bg-scrim focus-visible:focus-ring"
							>
								<Icon name="brush" size={16} />
							</button>
						</Tooltip>
					)}
					<ProfileCardMenu card={card} />
				</div>
			</div>

			<div className="relative flex items-end gap-2.5 px-4 -mt-9">
				<span className="relative shrink-0">
					<AvatarComponent
						url={user.avatar}
						placeholder={user.name}
						size="xl"
						isPro={Boolean(friend?.isPro)}
						className="border-4 rounded-full border-surface"
					/>
					{friend?.mood && <MoodBadge mood={friend.mood} />}
				</span>
				{status && (
					<span
						className={cn(
							'mb-2 min-w-0 truncate rounded-2xl px-3 py-1.5 text-xs text-image-fg',
							!status.color && 'bg-brand'
						)}
						style={
							status.color ? { backgroundColor: status.color } : undefined
						}
					>
						{status.content}
					</span>
				)}
			</div>

			<div className="flex flex-col gap-3 px-4 pt-2.5 pb-4">
				<div className="min-w-0">
					<div className="flex items-center gap-1.5">
						<span className="text-base font-bold truncate text-fg-strong">
							{user.name}
						</span>
						{friend?.isPro && <VipBadge size="xs" text={t('ui.vip.pro')} />}
					</div>
					<div dir="ltr" className="text-xs truncate text-fg-faint text-end">
						@{user.username}
					</div>
				</div>

				{(about.occupation || sharedInterests.length > 0) && (
					<ul className="flex flex-wrap gap-1.5">
						{about.occupation && (
							<li className="px-2.5 py-0.5 text-2xs border rounded-full text-fg bg-fill border-line">
								{about.occupation}
							</li>
						)}
						{sharedInterests.map((interest) => (
							<li
								key={interest.title}
								className="px-2.5 py-0.5 text-2xs rounded-full border text-brand bg-brand-fill border-brand-fill"
							>
								{interest.title}
							</li>
						))}
					</ul>
				)}

				{mutual.count > 0 && <MutualFriends mutual={mutual} />}

				{friend && <FriendDetails friend={friend} />}

				<ProfileCardActions card={card} />
			</div>
		</article>
	)
}

function MutualFriends({ mutual }: { mutual: FriendCard['mutual'] }) {
	const summary = mutualSummary(
		mutual.count,
		mutual.preview.map((person) => person.name)
	)
	const names = summary.names.join(t('friends.card.namesSeparator'))

	return (
		<div className="flex items-center gap-2 text-xs text-fg-muted">
			<span className="flex shrink-0">
				{mutual.preview.map((person, index) => (
					<AvatarComponent
						key={person.username}
						url={person.avatar}
						placeholder={person.name}
						size="xs"
						className={cn(
							'rounded-full border-2 border-surface',
							index > 0 && '-ms-2'
						)}
					/>
				))}
			</span>
			<span className="min-w-0">
				{t('friends.card.mutual', {
					count: mutual.count,
					names:
						summary.others > 0
							? t('friends.card.mutualOthers', {
									names,
									others: summary.others,
								})
							: names,
				})}
			</span>
		</div>
	)
}

interface FriendDetail {
	icon: IconName
	text: string
}

function FriendDetails({ friend }: { friend: NonNullable<FriendCard['friend']> }) {
	const { selected_timezone: timezone } = useGeneralSetting()
	const now = nowDate()
	const today = getCurrentDate(timezone.value).toDate()
	const since = friend.friendsSince
		? friendsSincePeriod(friend.friendsSince, now)
		: null
	const birthday = friend.birthday ? birthdayParts(friend.birthday, today) : null

	const items = [
		since && {
			icon: 'users',
			text:
				since.unit === 'new'
					? t('friends.card.sinceNew')
					: since.unit === 'months'
						? t('friends.card.sinceMonths', { count: since.count })
						: t('friends.card.sinceYears', { count: since.count }),
		},
		friend.city && { icon: 'location', text: friend.city },
		birthday && {
			icon: 'gift',
			text: birthday.isToday
				? t('friends.card.birthdayToday')
				: t('friends.card.birthday', {
						day: birthday.day,
						month: birthday.monthName,
					}),
		},
		{
			icon: 'calendar',
			text: t('friends.card.memberSince', {
				year: memberSinceYear(friend.memberSince),
			}),
		},
	].filter((item): item is FriendDetail => Boolean(item))

	return (
		<ul className="grid grid-cols-2 px-3 py-2.5 text-xs gap-x-3 gap-y-2 rounded-xl bg-fill text-fg-muted">
			{items.map((item) => (
				<li key={item.text} className="flex items-center min-w-0 gap-1.5">
					<Icon name={item.icon} size={12} className="shrink-0 text-fg-faint" />
					<span className="truncate">{item.text}</span>
				</li>
			))}
		</ul>
	)
}
