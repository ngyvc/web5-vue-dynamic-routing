import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  base: "/web5-vue-dynamic-routing/", // Set the base path for the application
  build: {
    outDir: "../public_html/web5-vue-dynamic-routing", // Set the output directory for the build
    emptyOutDir: true, // Clear the output directory before building
  },
})
