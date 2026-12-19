import { defineConfig } from 'vite';

export default defineConfig({
  // './' keeps asset paths relative so the build works on GitHub Pages,
  // Netlify, or any sub-folder without extra configuration.
  base: './',
});
