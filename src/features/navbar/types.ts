export type BirthdayConfettiKey = `birthday-confetti-${string}`

declare module '@/common/constants/store-keys' {
	interface StorageKV {
		blurModeConfirmed: boolean
		[key: BirthdayConfettiKey]: string
	}
}
