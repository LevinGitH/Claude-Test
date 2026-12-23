import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative Pfade, damit die App auch im Unterordner von GitHub Pages läuft.
  base: './',
  plugins: [react()],
})
