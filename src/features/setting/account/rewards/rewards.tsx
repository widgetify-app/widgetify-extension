import { useGetReferrals } from '@/services/user/referrals-service.hook'
import { ReferralCodeSection } from '../components/referral-code-section'
import { RequireVerification } from './components/require-verification'
import { useAuth } from '@/context/auth.context'
import { GiftsSection } from './components/gifts-section'

export const RewardsTab = () => {
	const { user } = useAuth()
	const canInvite = user?.phone !== null || (user?.email !== null && user?.verified)
	const { data, isLoading } = useGetReferrals({ enabled: canInvite })

	return (
		<div className="flex flex-col h-full gap-4 *:shrink-0">
			<GiftsSection />
			<RequireVerification mode="preview">
				<ReferralCodeSection
					code={data?.code}
					loading={isLoading || !canInvite}
				/>
			</RequireVerification>
		</div>
	)
}
