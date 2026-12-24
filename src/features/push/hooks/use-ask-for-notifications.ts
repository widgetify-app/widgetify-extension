import { useAuth } from '@/context/auth.context'
import { enablePush, pushAvailable } from '../utils/push'
import { usePushActions } from './use-push-actions'

export function useAskForNotifications(): () => Promise<boolean> {
	const { isAuthenticated } = useAuth()
	const { turnOn } = usePushActions()

	return pushAvailable() && isAuthenticated ? turnOn : enablePush
}
