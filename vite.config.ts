import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Must match the GitHub repository name for GitHub Pages.
  base: '/ytSEO/',
  plugins: [react(), tailwindcss()],
});
