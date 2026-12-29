// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Old addresses from the previous site keep working through these redirects.
export default defineConfig({
  site: 'https://www.pascalmethod.com',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('/thank-you') })],
  redirects: {
    '/case-studies': '/results',
    '/podcast': '/podcasts',
    '/about': '/team',
    '/services/google-ads': '/services/paid-search',
    '/services/google-shopping-ads': '/services/paid-search',
    '/services/youtube-ads': '/services/paid-search',
    '/services/facebook-ads': '/services/paid-social',
    '/services/tiktok-ads': '/services/paid-social',
    '/services/advertising-for-amazon': '/services/amazon-management',
    '/services/dsp-for-amazon': '/services/amazon-management',
    '/services/brand-mgmt-for-amazon': '/services/amazon-management',
    '/services/email-sms': '/services/email-sms-management',
  },
});
