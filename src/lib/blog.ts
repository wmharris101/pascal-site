import { sanityFetch } from './sanity';
import { POSTS_QUERY } from './queries';
import type { BlogPost } from './types';
import { readingTime } from './portableText';

export const CATEGORIES = ['Strategy', 'Paid search', 'Paid social', 'Amazon', 'Creative', 'Measurement', 'GEO', 'Retention'];

// Card colours cycle so the grid keeps the look of the design without needing photos.
const TILES = [
  { bg: '#0b0b0f', fg: '#a3a3ad' },
  { bg: '#2b3bff', fg: '#dde0ff' },
  { bg: '#c7ccff', fg: '#23264a' },
  { bg: '#e9e4d8', fg: '#55555f' },
  { bg: '#ff4d1a', fg: '#0b0b0f' },
];
export const tile = (i: number) => TILES[i % TILES.length];

export async function getPosts(): Promise<BlogPost[]> {
  const posts = await sanityFetch<BlogPost[]>(POSTS_QUERY, {}, []);
  return (posts ?? []).filter((p) => p.slug);
}

export const minutesFor = (p: BlogPost) => readingTime(p.body);
export const dateFmt = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
