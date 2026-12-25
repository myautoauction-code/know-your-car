import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://know-your-car.my-auto-action.workers.dev',
  vite: {
    plugins: [tailwindcss()],
  },
});
