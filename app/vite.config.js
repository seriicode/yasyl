import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import svgr from '@svgr/rollup'

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    svgr(),
  ],
  server: {
    proxy: {
      "/api": {
        target: "https://api.dev.yuusell.com",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  optimizeDeps: {
    include: [
      "react-icons/lu",
      "react-icons/fa",
    ],
  },
})