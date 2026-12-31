import { getMainClient } from '@/services/api'

interface DeleteCustomBrowserTitleResponse {
	success: boolean
	message: string
}

export async function deleteCustomBrowserTitleRequest(
	browserTitleId: string,
	options?: { keepalive?: boolean }
): Promise<DeleteCustomBrowserTitleResponse> {
	const client = getMainClient()
	const { data } = await client.delete<DeleteCustomBrowserTitleResponse>(
		`/market/browser-title/custom/${encodeURIComponent(browserTitleId)}`,
		options?.keepalive
			? { fetchOptions: { cache: 'no-cache', keepalive: true } }
			: undefined
	)
	return data
}
