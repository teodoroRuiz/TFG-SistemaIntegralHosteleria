import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  preview: {
    // Necesario para que "vite preview" acepte peticiones con el Host de Railway
    // (por defecto Vite rechaza cualquier Host que no sea localhost).
    allowedHosts: ['.railway.app'],
  },
})