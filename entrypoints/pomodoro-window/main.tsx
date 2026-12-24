import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/index.css'
import { AppearanceProvider } from '@/context/appearance.context'
import { AuthProvider } from '@/context/auth.context'
import { ThemeProvider } from '@/context/theme.context'
import { PomodoroWindow } from '@/features/widgets/tools/pomodoro/pomodoro-window/pomodoro-window'

const container = document.getElementById('root')
if (!container) throw new Error('pomodoro-window.html has no #root element')

createRoot(container).render(
	<QueryClientProvider client={new QueryClient()}>
		<AuthProvider>
			<ThemeProvider>
				<AppearanceProvider>
					<PomodoroWindow />
				</AppearanceProvider>
			</ThemeProvider>
		</AuthProvider>
	</QueryClientProvider>
)
