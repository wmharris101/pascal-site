// One place for facts that show up across the site. Edit here, not in every page.
export const SITE = {
  name: 'Pascal Method',
  url: 'https://www.pascalmethod.com',
  tagline: 'We already did the math.',
  description:
    'Pascal Method is a performance marketing agency that works as an extension of your team. We plan, test, model and repeat across paid social, Google, YouTube, Amazon and creative, held to profit instead of platform ROAS.',
  email: 'hello@pascalmethod.com',
  offices: [
    { city: 'Stillwater, MN', line: '1015 Olive St. W.' },
    { city: 'Springfield, MO', line: '405 N Jefferson Ave, Suite 1064, 65806' },
  ],
  // Leave a URL empty and its icon is hidden in the footer.
  social: {
    linkedin: '',
    instagram: '',
    youtube: '',
    tiktok: '',
    x: '',
  },
  // Leave empty and the link is hidden until the page exists.
  legal: { privacy: '/privacy', terms: '/terms', accessibility: '/accessibility', cookies: '/cookies' },
  clutchUrl: 'https://clutch.co/profile/elumynt', // Elumynt profile for now; OMG's is https://clutch.co/profile/omg-commerce
  // Tracking. GTM container for www.pascalmethod.com. GA4 (G-XV2LCBQN09) is added as a tag inside Tag Manager, not here.
  gtmId: 'GTM-MLQFLQR8',
  // Where lead forms POST (JSON). Leave empty and forms fall back to opening a pre-filled email.
  // Example for Formspree: 'https://formspree.io/f/xxxxxxxx'
  formEndpoint: '',
};
