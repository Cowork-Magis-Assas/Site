import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://cowork-magis.org',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
