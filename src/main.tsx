import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import App from './App'
import './styles.css'

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } })
const theme = createTheme({ palette: { primary: { main: '#4f46e5' }, background: { default: '#f4f6fb' } }, shape: { borderRadius: 12 }, typography: { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' } })

createRoot(document.getElementById('root')!).render(
  <StrictMode><QueryClientProvider client={queryClient}><ThemeProvider theme={theme}><CssBaseline /><App /></ThemeProvider></QueryClientProvider></StrictMode>,
)
