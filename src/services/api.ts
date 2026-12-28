import axios, {
	type AxiosError,
	type AxiosInstance,
	type AxiosRequestConfig,
	type AxiosResponse,
	type InternalAxiosRequestConfig,
} from 'axios'
import { getFromStorage, setToStorage } from '@/common/storage'
import { callEvent } from '@/common/utils/call-event'
import { createRefreshCoordinator } from '@/services/auth/refresh-policy'

export type ApiError = AxiosError

const API_URL = import.meta.env.VITE_API || 'https://api.widgetify.ir'

const VERSION = browser.runtime.getManifest().version

const IGNORE_ENDPOINTS = [
	'/auth/signin',
	'/auth/signup',
	'/auth/otp',
	'/auth/otp/verify',
	'/auth/oauth/google',
]

let instance: AxiosInstance | null = null

export const FRESH_REQUEST: AxiosRequestConfig = {
	fetchOptions: { cache: 'reload' },
}

export const QUICK_REQUEST: AxiosRequestConfig = {
	timeout: 10_000,
}

const refreshCoordinator = createRefreshCoordinator({
	getRefreshToken: () => getFromStorage('refresh_token'),
	requestRefresh: async (refreshToken) => {
		const response = await axios.post(
			`${API_URL}/auth/refresh`,
			{
				refresh_token: refreshToken,
			},
			{ timeout: QUICK_REQUEST.timeout }
		)
		return response.data
	},
	saveAccessToken: (token) => setToStorage('auth_token', token),
	onUnauthorized: () => {
		callEvent('auth_logout', null)
	},
})

export function getMainClient(): AxiosInstance {
	if (instance) {
		return instance
	}

	if (!API_URL) {
		throw new Error('API base URL is not defined')
	}

	instance = axios.create({
		baseURL: API_URL,
		adapter: 'fetch',
		fetchOptions: { cache: 'no-cache' },
		headers: {
			client: 'widgetify-extension',
			version: VERSION,
		},
	})

	instance.interceptors.request.use(async (config) => {
		const token = await getFromStorage('auth_token')

		if (token) {
			config.headers.Authorization = `Bearer ${token}`
		} else {
			delete config.headers.Authorization
		}

		return config
	})

	instance.interceptors.response.use(
		(response: AxiosResponse) => response,
		async (error: AxiosError) => {
			const originalRequest = error.config as
				| (InternalAxiosRequestConfig & {
						_retry?: boolean
				  })
				| undefined

			if (!originalRequest) {
				return Promise.reject(error)
			}

			if (
				IGNORE_ENDPOINTS.some((endpoint) =>
					originalRequest.url?.includes(endpoint)
				)
			) {
				return Promise.reject(error)
			}

			if (error.response?.status === 401 && !originalRequest._retry) {
				originalRequest._retry = true

				const outcome = await refreshCoordinator.refresh()

				if (outcome.status === 'unauthorized') {
					return Promise.reject(error)
				}

				if (outcome.status === 'transient') {
					return Promise.reject(outcome.error)
				}

				if (!originalRequest.headers) {
					return Promise.reject(error)
				}

				originalRequest.headers.Authorization = `Bearer ${outcome.token}`

				return getMainClient()(originalRequest)
			}

			return Promise.reject(error)
		}
	)

	return instance
}

export async function safeAwait<E, T>(promise: Promise<any>): Promise<[E, T]> {
	try {
		const result = await promise
		// @ts-expect-error
		return [null, result as T]
	} catch (error) {
		// @ts-expect-error
		return [error, null]
	}
}
