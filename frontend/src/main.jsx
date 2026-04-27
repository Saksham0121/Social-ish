import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { DEMO } from './lib/api'
import { ensureDemoSession } from './lib/demoApi'
import DemoBadge from './components/DemoBadge'

if (DEMO) ensureDemoSession()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      {/* Respect the device's reduce-motion setting for every framer animation */}
      <MotionConfig reducedMotion="user">
        <App />
        {DEMO && <DemoBadge />}
      </MotionConfig>
    </BrowserRouter>
  </StrictMode>
)
