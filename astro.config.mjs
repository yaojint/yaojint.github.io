// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://yaojint.github.io',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      // 只收录实际生成的公开页面；草稿不会生成页面，因此不会被收录
      filter: (page) => !page.includes('/404'),
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
  },
});
