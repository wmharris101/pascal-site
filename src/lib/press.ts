import { sanityFetch } from './sanity';
import { PRESS_QUERY } from './queries';
import type { PressItem } from './types';

// The filter buttons on the Press page, in the order they appear. A button only shows up
// once at least one item of that type exists.
export const KINDS = [
  { value: 'mention', label: 'Featured' },
  { value: 'interview', label: 'Interviews' },
  { value: 'podcast', label: 'Podcasts' },
  { value: 'award', label: 'Awards' },
  { value: 'byline', label: 'Written by us' },
] as const;

export async function getPress(): Promise<PressItem[]> {
  const items = await sanityFetch<PressItem[]>(PRESS_QUERY, {}, []);
  return (items ?? []).filter((i) => i.title && i.externalUrl);
}

const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
/** "Aug 2024" from a Sanity date ("2024-08-08"). Empty when there is no date. */
export const pressDate = (d?: string) => (d ? fmt.format(new Date(`${d.slice(0, 10)}T00:00:00Z`)) : '');

/** Falls back to the link's domain when no publication name was entered. */
export const publicationOf = (i: PressItem) => {
  if (i.publication) return i.publication;
  try {
    return new URL(i.externalUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
