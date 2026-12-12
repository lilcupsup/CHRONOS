import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return id.endsWith('three.core.js') ? 'geometry' : 'three'
        }
      }
    }
  }
})
