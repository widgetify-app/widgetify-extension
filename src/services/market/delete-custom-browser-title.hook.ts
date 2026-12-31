import { getMainClient } from '@/services/api'

interface DeleteCustomBrowserTitleResponse {
	success: boolean
	message: string
}

export async function deleteCustomBrowserTitleRequest(
	browserTitleId: string
): Promise<DeleteCustomBrowserTitleResponse> {
	const client = getMainClient()
	const { data } = await client.delete<DeleteCustomBrowserTitleResponse>(
		`/market/browser-title/custom/${encodeURIComponent(browserTitleId)}`
	)
	return data
}
