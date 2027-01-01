import { defineField, defineType } from 'sanity';

const CATEGORIES = ['Strategy', 'Acquisition', 'Creative', 'Measurement', 'Operations', 'Retention', 'AI', 'Leadership'];

export default defineType({
  name: 'podcastEpisode',
  title: 'Podcast Episode',
  type: 'document',
  groups: [
    { name: 'basics', title: 'Basics', default: true },
    { name: 'listen', title: 'Audio and video' },
    { name: 'content', title: 'Show notes' },
    { name: 'guest', title: 'Guest' },
  ],
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', group: 'basics', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'basics',
      options: { source: 'title' },
      description: 'Becomes pascalmethod.com/podcast/<show>/<slug>.',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'show', title: 'Show', type: 'reference', group: 'basics', to: [{ type: 'podcastShow' }], validation: (r) => r.required() }),
    defineField({ name: 'episodeNumber', title: 'Episode number', type: 'number', group: 'basics' }),
    defineField({ name: 'publishedAt', title: 'Published at', type: 'datetime', group: 'basics', validation: (r) => r.required() }),
    defineField({ name: 'category', title: 'Category', type: 'string', group: 'basics', options: { list: CATEGORIES }, description: 'Optional. Shows as a badge; filter pills appear once two or more categories are in use.' }),
    defineField({ name: 'description', title: 'Summary', type: 'text', group: 'basics', description: 'Two or three sentences. Used on cards, in search results and for sharing.' }),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      group: 'basics',
      options: { hotspot: true },
      fields: [defineField({ name: 'alt', title: 'Alt text', type: 'string' })],
    }),
    defineField({ name: 'coverImageUrl', title: 'Cover image URL (fallback)', type: 'url', group: 'basics', description: 'Used when no image is uploaded. The import fills this from the podcast feed.' }),

    defineField({ name: 'audioUrl', title: 'Audio file URL (.mp3)', type: 'url', group: 'listen', description: 'Direct link to the audio file. Powers the built-in player.' }),
    defineField({ name: 'audioEmbedUrl', title: 'Player embed URL', type: 'url', group: 'listen', description: 'Optional. A Captivate, Libsyn, Spotify or Apple embed address. Replaces the built-in player if filled in.' }),
    defineField({ name: 'youtubeUrl', title: 'YouTube URL', type: 'url', group: 'listen', description: 'Optional. Shows the video above the audio.' }),
    defineField({ name: 'durationSeconds', title: 'Length (seconds)', type: 'number', group: 'listen' }),

    defineField({ name: 'keyTakeaways', title: 'Key takeaways', type: 'array', group: 'content', of: [{ type: 'string' }], description: 'Bullets for "What you will learn".' }),
    defineField({
      name: 'body',
      title: 'Show notes',
      type: 'array',
      group: 'content',
      of: [
        {
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Heading', value: 'h2' },
            { title: 'Subheading', value: 'h3' },
          ],
          lists: [{ title: 'Bullet', value: 'bullet' }, { title: 'Numbered', value: 'number' }],
          marks: {
            decorators: [{ title: 'Bold', value: 'strong' }, { title: 'Italic', value: 'em' }],
            annotations: [
              {
                name: 'link',
                type: 'object',
                title: 'Link',
                fields: [defineField({ name: 'href', type: 'url', title: 'URL' })],
              },
            ],
          },
        },
      ],
    }),
    defineField({ name: 'transcript', title: 'Transcript', type: 'text', rows: 20, group: 'content', description: 'Optional. Plain text. Blank lines start a new paragraph.' }),

    defineField({ name: 'guestName', title: 'Guest name', type: 'string', group: 'guest' }),
    defineField({ name: 'guestRole', title: 'Guest title and company', type: 'string', group: 'guest', description: 'For example: Founder and CEO, Paking Duck.' }),
    defineField({ name: 'guestBio', title: 'Guest bio', type: 'text', group: 'guest' }),
    defineField({ name: 'guestPhoto', title: 'Guest photo', type: 'image', group: 'guest', options: { hotspot: true } }),

    defineField({ name: 'externalId', title: 'Feed ID', type: 'string', readOnly: true, description: 'Set by the import script so it never adds the same episode twice.' }),
  ],
  orderings: [
    { title: 'Newest first', name: 'dateDesc', by: [{ field: 'publishedAt', direction: 'desc' }] },
    { title: 'Episode number', name: 'numDesc', by: [{ field: 'episodeNumber', direction: 'desc' }] },
  ],
  preview: {
    select: { title: 'title', show: 'show.title', num: 'episodeNumber', media: 'coverImage' },
    prepare: ({ title, show, num, media }: any) => ({ title, subtitle: [show, num ? `Ep. ${num}` : null].filter(Boolean).join(' · '), media }),
  },
});
