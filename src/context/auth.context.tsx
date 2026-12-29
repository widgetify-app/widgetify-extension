import { useQueryClient } from '@tanstack/react-query'
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react'
import {
	clearLocalStorage,
	clearStorage,
	getFromStorage,
	setToStorage,
} from '@/common/storage'
import { listenEvent } from '@/common/utils/call-event'
import { type UserProfile, useGetUserProfile } from '@/services/user/user-service.hook'
import { userKeys } from '@/services/user/user.keys'

interface AuthContextType {
	isAuthenticated: boolean
	token: string | null
	user: UserProfile | null
	isVip: boolean
	isLoadingUser: boolean
	profilePercentage: number
	isSuccessFetchingUser: boolean
	signIns: number
	login: (token: string) => Promise<void>
	logout: () => Promise<void>
	refetchUser: () => Promise<UserProfile | null>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
	const [token, setToken] = useState<string | null>(null)
	const [cachedUser, setCachedUser] = useState<UserProfile | null>(null)
	const queryClient = useQueryClient()
	const [initialLoading, setInitialLoading] = useState(true)
	const [signIns, setSignIns] = useState(0)
	const logoutInFlightRef = useRef<Promise<void> | null>(null)

	const {
		data: userProfile,
		refetch: userRefetch,
		isLoading,
		isSuccess,
	} = useGetUserProfile({
		enabled: !!token,
	})

	const activeUser = userProfile || cachedUser

	const logout = () => {
		if (logoutInFlightRef.current) return logoutInFlightRef.current

		const task = (async () => {
			try {
				try {
					await clearStorage()
				} catch (err) {
					console.error('Failed to clear storage:', err)
				}
				try {
					clearLocalStorage()
				} catch {}
				queryClient.clear()
				setToken(null)
				setCachedUser(null)
			} finally {
				logoutInFlightRef.current = null
			}
		})()

		logoutInFlightRef.current = task
		return task
	}

	useEffect(() => {
		async function loadAuth() {
			const [savedToken, savedProfile] = await Promise.all([
				getFromStorage('auth_token'),
				getFromStorage('profile'),
			])
			if (savedToken) {
				setToken(savedToken)
			}
			if (savedProfile) {
				setCachedUser(savedProfile)
			}
			setInitialLoading(false)
		}

		loadAuth()

		const logoutEvent = listenEvent('auth_logout', () => {
			void logout()
		})

		return () => {
			logoutEvent()
		}
	}, [])

	const login = async (newToken: string) => {
		await setToStorage('auth_token', newToken)
		setToken(newToken)
		setSignIns((count) => count + 1)
		queryClient.invalidateQueries({ queryKey: userKeys.profile })
	}

	const refetchUser = async (): Promise<UserProfile | null> => {
		if (!token) return null
		try {
			const result = await userRefetch()
			return result.data || null
		} catch (error) {
			console.error('Failed to refetch user:', error)
			return null
		}
	}

	return (
		<AuthContext.Provider
			value={{
				isAuthenticated: !!token,
				token,
				user: activeUser || null,
				isVip: Boolean(activeUser?.isVip ?? false),
				isLoadingUser: initialLoading || (!!token && isLoading && !cachedUser),
				login,
				signIns,
				logout,
				profilePercentage:
					calculateProgressPercentage(activeUser?.progressbar || []) || 0,
				refetchUser,
				isSuccessFetchingUser: isSuccess,
			}}
		>
			{children}
		</AuthContext.Provider>
	)
}

export function useAuth() {
	const context = useContext(AuthContext)
	if (context === undefined) {
		throw new Error('useAuth must be used within an AuthProvider')
	}
	return context
}

function calculateProgressPercentage(progressArray: UserProfile['progressbar']) {
	if (!progressArray || progressArray.length === 0) {
		return 0
	}

	const doneItems = progressArray.filter((item) => item.isDone === true).length

	const percentage = Math.round((doneItems / progressArray.length) * 100)
	if (percentage === 100) return 0
	return percentage
}
