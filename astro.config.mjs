// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // PLACEHOLDER: replace with the real production domain
  site: 'https://nguyen-agn.vercel.app',
  i18n: { defaultLocale: 'en', locales: ['en', 'vi'], routing: { prefixDefaultLocale: false } },
  integrations: [sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en-US', vi: 'vi-VN' } } })],
  fonts: [
    { provider: fontProviders.fontsource(), name: 'Space Grotesk', cssVariable: '--font-display', weights: [500, 700], styles: ['normal'], subsets: ['latin', 'latin-ext', 'vietnamese'], display: 'optional' },
    { provider: fontProviders.fontsource(), name: 'Inter', cssVariable: '--font-body', weights: [400, 600], styles: ['normal'], subsets: ['latin', 'latin-ext', 'vietnamese'], display: 'swap' },
  ],
});
