import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue()
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    proxy: {
      '/api/erp': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        secure: false
      },
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false
      }
    }
  },
  build: {
    // Optimizaciones para producción
    target: 'es2015',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remover console.log en producción
        drop_debugger: true
      }
    },
    rollupOptions: {
      output: {
        // Separar chunks para mejor caching
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router'],
          'ui-components': [
            './src/components/Header.vue',
            './src/components/Footer.vue'
          ]
        },
        // Nombres de archivos con hash para cache busting
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.')
          const ext = info[info.length - 1]
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
            return `img/[name]-[hash][extname]`
          } else if (/woff2?|eot|ttf|otf/i.test(ext)) {
            return `fonts/[name]-[hash][extname]`
          }
          return `assets/[name]-[hash][extname]`
        }
      }
    },
    // Aumentar el límite de tamaño de chunk antes de mostrar warning
    chunkSizeWarningLimit: 1000,
    // Sourcemaps solo en desarrollo
    sourcemap: false
  }
})

// COMENTARIOS IMPORTANTES

//  * Cuando estás en un entorno de producción y el dominio es dominio.com, la configuración del proxy en Vite ya no es necesaria porque tanto el frontend como el backend estarán desplegados juntos en un mismo servidor o en servidores conectados. En lugar de usar un proxy, lo que necesitas hacer es asegurarte de que el servidor backend sirva tanto los archivos estáticos del frontend como las rutas API.
