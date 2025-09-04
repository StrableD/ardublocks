import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, '../renderer'),
      '@shared': resolve(__dirname, '../shared')
    }
  },
  base: './',
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true
  }
})
