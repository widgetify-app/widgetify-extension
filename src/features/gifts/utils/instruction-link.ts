import { type ResolvedLink, resolveLink } from '@/common/utils/resolve-link'
import type { GiftInstruction } from '@/services/gifts/gifts.interface'

export function instructionLink(
	instruction: GiftInstruction | null
): ResolvedLink | null {
	const resolved = resolveLink(instruction?.link)

	return resolved?.kind === 'internal' ? resolved : null
}
