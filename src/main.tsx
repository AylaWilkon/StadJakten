import { startCloud } from './lib/cloud'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/andika/latin-400.css'
import '@fontsource/andika/latin-700.css'
import '@fontsource/grandstander/latin-700.css'
import './index.css'
import App from './App.tsx'
import { startInstallListener } from './lib/install'

startInstallListener()
startCloud()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
