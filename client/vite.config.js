import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { env } from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    enabled: env.TRENEDU_VITE_DEVTOOLS === '1',
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
})
