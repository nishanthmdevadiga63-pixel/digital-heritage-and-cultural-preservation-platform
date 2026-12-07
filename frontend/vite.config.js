import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// index.html uses %VITE_SITE_URL% for social previews; an unset address falls back to a relative path.
process.env.VITE_SITE_URL ??= ''

export default defineConfig({
  plugins: [react()],
})
