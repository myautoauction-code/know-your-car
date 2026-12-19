import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://know-your-car.pages.dev',
  vite: {
    plugins: [tailwindcss()],
  },
});
