import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import config from './site.config.json' with { type: 'json' };

export default defineConfig({
  site: config.url,
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  // Images are resized for each screen.
  image: { layout: 'constrained' },
  vite: { plugins: [tailwindcss()] },
});
