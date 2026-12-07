import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/anek-kannada/wdth.css'
import '@fontsource/tiro-kannada/400.css'
import './styles/base.css'
import App from './App.jsx'
import { CatalogueProvider } from './data/CatalogueContext.jsx'
import { AuthProvider } from './data/AuthContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <CatalogueProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </CatalogueProvider>
    </BrowserRouter>
  </StrictMode>,
)
