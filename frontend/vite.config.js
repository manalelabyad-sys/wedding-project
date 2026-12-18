// ------------------------------------------------------------------
// vite.config.js  -  Configuration Vite (serveur de developpement)
//
// Le "proxy" evite les problemes de CORS en developpement :
// les requetes vers /api, /media et /uploads partent vers l'API Express
// (port 4000). SANS /uploads, les photos envoyees par la galerie
// renverraient la page HTML au lieu de l'image (elles n'apparaitraient pas).
// ------------------------------------------------------------------
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
      '/media': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
});
