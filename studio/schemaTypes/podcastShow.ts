import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'podcastShow',
  title: 'Podcast Show',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Show name', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title' },
      description: 'Becomes the address: pascalmethod.com/podcast/<slug>. Use up-arrow-podcast or ecommerce-evolution-podcast.',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'hostName', title: 'Host name', type: 'string', description: 'Shown as "Hosted by …". Use this for hosts who are not in the People list.' }),
    defineField({ name: 'tagline', title: 'Tagline', type: 'string', description: 'One line under the show name.' }),
    defineField({ name: 'description', title: 'Description', type: 'text' }),
    defineField({ name: 'coverArt', title: 'Cover art', type: 'image', options: { hotspot: true } }),
    defineField({
      name: 'coverArtUrl',
      title: 'Cover art URL (fallback)',
      type: 'url',
      description: 'Only used when no cover art image is uploaded.',
    }),
    defineField({
      name: 'listenLinks',
      title: 'Listen links',
      type: 'array',
      description: 'Apple Podcasts, Spotify, YouTube and so on. Shown as buttons on the show page and every episode page.',
      of: [
        {
          type: 'object',
          name: 'listenLink',
          fields: [
            defineField({ name: 'platform', title: 'Platform', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'url', title: 'URL', type: 'url', validation: (r) => r.required() }),
          ],
          preview: { select: { title: 'platform', subtitle: 'url' } },
        },
      ],
    }),
    defineField({
      name: 'rssFeedUrl',
      title: 'RSS feed URL',
      type: 'url',
      description: 'Used by the import script to pull in new episodes. Leave blank to let the script look it up from Apple Podcasts.',
    }),
    defineField({
      name: 'hosts',
      title: 'Hosts (People)',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'person' }] }],
    }),
    defineField({ name: 'order', title: 'Order on the Podcasts page', type: 'number' }),
  ],
  orderings: [{ title: 'Order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'title', subtitle: 'hostName', media: 'coverArt' },
  },
});
