import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
//import fs from 'fs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    TanStackRouterVite({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),

      // fix loading all icon chunks in dev mode
      // https://github.com/tabler/tabler-icons/issues/1233
      '@tabler/icons-react': '@tabler/icons-react/dist/esm/icons/index.mjs',
    },
  },
  server: {
    // https: {
    //   key: fs.readFileSync('/Applications/XAMPP/xamppfiles/etc/ssl/localhost.key'),
    //   cert: fs.readFileSync('/Applications/XAMPP/xamppfiles/etc/ssl/localhost.crt'),
    // },
    proxy: {
      "/api": {
        target: "http://localhost/crm/backend/public/api/v1",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
      "/storage": {
        target: "http://localhost/crm/backend/public/storage",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/storage/, ""),
      },
    },
  }
})