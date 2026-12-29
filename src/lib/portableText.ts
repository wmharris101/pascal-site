import { toHTML } from '@portabletext/to-html';
import { urlFor } from './sanity';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const escAttr = (t: string) => String(t ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Renders a post body to semantic HTML. Typography comes from the .prose rules in global.css. */
export function renderBody(body: any): string {
  if (!body) return '';
  return toHTML(body, {
    components: {
      block: {
        h2: ({ children, value }) => {
          const text = (value.children ?? []).map((c: any) => c.text).join('');
          return `<h2 id="${slugify(text)}">${children}</h2>`;
        },
      },
      types: {
        image: ({ value }) =>
          `<figure><img src="${urlFor(value).width(1200).url()}" alt="${escAttr(value.alt)}" loading="lazy" />${value.alt ? `<figcaption>${escAttr(value.alt)}</figcaption>` : ''}</figure>`,
      },
    },
  });
}

/** Extracts H2 headings from a post body for the table-of-contents sidebar. */
export function extractHeadings(body: any): { id: string; text: string }[] {
  if (!body || !Array.isArray(body)) return [];
  return body
    .filter((block: any) => block._type === 'block' && block.style === 'h2')
    .map((block: any) => {
      const text = (block.children ?? []).map((c: any) => c.text).join('');
      return { id: slugify(text), text };
    });
}

/** Rough reading time estimate from Portable Text word count (~200wpm). */
export function readingTime(body: any): number {
  if (!body || !Array.isArray(body)) return 1;
  const words = body
    .filter((block: any) => block._type === 'block')
    .flatMap((block: any) => (block.children ?? []).map((c: any) => c.text ?? ''))
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
