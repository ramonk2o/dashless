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
  // The colors of blocks of code come from theme.css.
  markdown: { shikiConfig: { theme: 'css-variables' } },
  vite: { plugins: [tailwindcss()] },
});
