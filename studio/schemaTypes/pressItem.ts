import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'pressItem',
  title: 'Press Item',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Headline', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'kind',
      title: 'Type',
      type: 'string',
      description: 'Decides which filter button the item appears under on the Press page.',
      options: {
        list: [
          { title: 'Featured (an article that quotes or mentions us)', value: 'mention' },
          { title: 'Interview', value: 'interview' },
          { title: 'Podcast appearance', value: 'podcast' },
          { title: 'Award or ranking', value: 'award' },
          { title: 'Written by us (guest article)', value: 'byline' },
        ],
        layout: 'radio',
      },
      initialValue: 'mention',
    }),
    defineField({ name: 'publication', title: 'Publication or show name', type: 'string', description: 'e.g. "Forbes" or "Inspired Insider Podcast". Shown above the headline.' }),
    defineField({ name: 'author', title: 'Author or host', type: 'string', description: 'Optional. Who wrote the piece or hosted the show.' }),
    defineField({ name: 'summary', title: 'Short summary', type: 'text', rows: 3, description: 'One or two sentences. Optional.' }),
    defineField({ name: 'externalUrl', title: 'Link to the article, episode or page', type: 'url', validation: (r) => r.required() }),
    defineField({ name: 'publishedAt', title: 'Published date', type: 'date', description: 'Optional. Items without a date appear at the end of the list.' }),
    defineField({ name: 'thumbnail', title: 'Image', type: 'image', options: { hotspot: true }, description: 'The article\'s main image, shown on the Press page card. Optional; cards without one get a colored tile.' }),
    defineField({ name: 'publisherLogo', title: 'Publisher logo', type: 'image', options: { hotspot: true }, description: 'Optional. Kept for later use.' }),
  ],
  orderings: [
    { title: 'Newest first', name: 'dateDesc', by: [{ field: 'publishedAt', direction: 'desc' }] },
  ],
  preview: {
    select: { title: 'title', subtitle: 'publication', media: 'thumbnail', fallback: 'publisherLogo' },
    prepare: ({ title, subtitle, media, fallback }) => ({ title, subtitle, media: media ?? fallback }),
  },
});
