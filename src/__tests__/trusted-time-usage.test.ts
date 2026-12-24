import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SYSTEM_CLOCK = /\bDate\.now\(\)|new Date\(\)|\b(moment|jalaliMoment)\(\)/g

const MEASURES_ITS_OWN_TIME: Record<string, number> = {
	'src/analytics.ts': 1,
	'src/common/storage.ts': 2,
	'src/common/utils/pomodoro-store.ts': 1,
	'src/common/utils/trusted-time.ts': 1,
	'src/components/ui/select/select.tsx': 1,
	'src/features/mobile-promo/mobile-promo.tsx': 2,
	'src/features/navbar/hooks/use-sync-account.ts': 2,
	'src/features/push/components/push-ask.tsx': 1,
	'src/features/push/push.tsx': 2,
	'src/features/widgets/hooks/use-widget-operations.ts': 2,
	'src/features/widgets/notes/notes.context.tsx': 2,
	'src/features/widgets/partner-widget/partner-widget.widget.tsx': 1,
	'src/features/widgets/pet/pet.context.tsx': 2,
	'src/features/widgets/search/hooks/use-search-history.ts': 1,
	'src/features/widgets/tools/hooks/use-pomodoro-timer.ts': 4,
	'src/features/widgets/tools/pomodoro/components/request-notification-modal.tsx': 1,
	'src/features/widgets/tools/utils/pomodoro-actions.ts': 8,
	'src/features/widgets/utils/browser-bookmarks.ts': 1,
	'src/features/widgets/utils/instance-id.ts': 1,
	'src/features/widgets/utils/layout-engine/layout-engine.ts': 1,
	'src/features/widgets/utils/widget-note-helpers.ts': 1,
	'src/services/date/get-server-clock-offset.ts': 1,
	'src/services/date/sync-clock.hook.ts': 2,
	'src/services/extension/get-notifications.hook.ts': 2,
	'src/services/network/get-network-info.ts': 2,
	'src/services/pomodoro/settle-pomodoro-end.ts': 2,
}

function walk(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name)
		if (statSync(path).isDirectory()) return name === '__tests__' ? [] : walk(path)
		return [path.split('\\').join('/')]
	})
}

function systemClockReads(): Record<string, number> {
	const reads: Record<string, number> = {}

	for (const path of walk('src').filter((file) => /\.tsx?$/.test(file))) {
		const count = readFileSync(path, 'utf8').match(SYSTEM_CLOCK)?.length ?? 0
		if (count > 0) reads[path] = count
	}

	return reads
}

describe('the system clock', () => {
	it('is read directly only where a wrong clock cannot show', () => {
		expect(systemClockReads()).toEqual(MEASURES_ITS_OWN_TIME)
	})
})
