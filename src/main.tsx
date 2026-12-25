import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider, useTheme } from 'next-themes'
import { Toaster } from 'sonner'
import './index.css'
import { Background } from './components/layout/Background'
import { SnowCover } from './components/layout/SnowCover'
import { Snowfall } from './components/layout/Snowfall'
import App from './App'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function ThemedToaster() {
  const { resolvedTheme } = useTheme()
  return <Toaster position="top-right" theme={resolvedTheme === 'dark' ? 'dark' : 'light'} richColors />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <Background />
        <App />
        <Snowfall />
        <SnowCover />
        <ThemedToaster />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)
