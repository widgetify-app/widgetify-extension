import infoEffect from '@/assets/sound-effects/alarm_info.mp3'
type infoAlarmType = 'success' | 'info'
let alarms: Record<infoAlarmType, string> = {
	success: 'https://cdn.widgetapp.ir/effects/alarm-success.mp3',
	info: '',
}

const bundled: Partial<Record<infoAlarmType, string>> = {
	info: infoEffect,
}

let audioCache: Partial<Record<infoAlarmType, HTMLAudioElement>> = {}

export async function playAlarm(type: infoAlarmType) {
	if (!audioCache[type]) {
		const alarm = bundled[type] ?? alarms[type]
		const audio = new Audio(alarm)
		audio.preload = 'auto'
		audioCache[type] = audio
		await new Promise((resolve) => {
			audio.addEventListener('canplaythrough', resolve, { once: true })
			audio.addEventListener('error', resolve, { once: true })
		})
	}
	const audio = audioCache[type]
	audio.currentTime = 0
	audio.volume = 0.2
	await audio.play()
}
