import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { getRuntime } from './app/runtime'
import App from './ui/App.tsx'

getRuntime()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
