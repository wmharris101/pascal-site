import { sanityFetch, urlFor } from './sanity';
import { SHOWS_QUERY, EPISODES_QUERY, EPISODE_DETAIL_QUERY } from './queries';
import type { PodcastShow, PodcastEpisode } from './types';

// Built-in copy of the two shows. It keeps /podcast/<show> alive before Sanity has any
// content, and any field filled in on the show document in Sanity wins over it.
const FALLBACK_SHOWS: PodcastShow[] = [
  {
    title: 'Up Arrow Podcast',
    slug: 'up-arrow-podcast',
    hostName: 'William Harris',
    tagline: 'Founders, operators and investors on growing a business and its profit.',
    description:
      'Founders, operators and investors share what it takes to grow a business and its profit to the next level. Hosted by William Harris.',
    coverArtUrl: '/podcasts/up-arrow.jpg',
    order: 2,
    listenLinks: [
      { platform: 'Apple Podcasts', url: 'https://podcasts.apple.com/us/podcast/up-arrow-podcast/id1686736096' },
      { platform: 'Spotify', url: 'https://open.spotify.com/show/3VOqxnoXRyNNq1nsvL3P24' },
      { platform: 'YouTube', url: 'https://www.youtube.com/channel/UCrGSAXmgmMtYux-uSgsvTaA' },
    ],
  },
  {
    title: 'eCommerce Evolution',
    slug: 'ecommerce-evolution-podcast',
    hostName: 'Brett Curry',
    tagline: "What's new and what's next in ecommerce.",
    description:
      "Fresh interviews with the merchants, vendors and experts shaping ecommerce: what's new and what's next. Hosted by Brett Curry.",
    coverArtUrl: '/podcasts/ecommerce-evolution.jpg',
    order: 1,
    listenLinks: [
      { platform: 'Apple Podcasts', url: 'https://podcasts.apple.com/us/podcast/ecommerce-evolution/id1199607462' },
      { platform: 'Spotify', url: 'https://open.spotify.com/show/08Tj0iGXFHuzakEDlaFpfi' },
      { platform: 'YouTube', url: 'https://www.youtube.com/playlist?list=PLyhZzeaFTzwOqbOUL_Z_2pJ7MwWrHMGQC' },
    ],
  },
];

let showsCache: Promise<PodcastShow[]> | null = null;
let episodesCache: Promise<PodcastEpisode[]> | null = null;

export function getShows(): Promise<PodcastShow[]> {
  showsCache ??= (async () => {
    const fromSanity = await sanityFetch<PodcastShow[]>(SHOWS_QUERY, {}, []);
    const bySlug = new Map<string, PodcastShow>();
    for (const s of FALLBACK_SHOWS) bySlug.set(s.slug, s);
    for (const s of fromSanity ?? []) {
      if (!s.slug) continue;
      const base = bySlug.get(s.slug) ?? ({} as PodcastShow);
      const clean = Object.fromEntries(Object.entries(s).filter(([, v]) => v != null && !(Array.isArray(v) && v.length === 0)));
      bySlug.set(s.slug, { ...base, ...clean } as PodcastShow);
    }
    return [...bySlug.values()].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  })();
  return showsCache;
}

export function getEpisodes(): Promise<PodcastEpisode[]> {
  episodesCache ??= sanityFetch<PodcastEpisode[]>(EPISODES_QUERY, {}, []).then((e) => e ?? []);
  return episodesCache;
}

/** The long parts of one episode (show notes and transcript), fetched only for that episode's own page. */
const detailCache = new Map<string, Promise<Pick<PodcastEpisode, 'body' | 'transcript'>>>();
export function getEpisodeDetail(id: string): Promise<Pick<PodcastEpisode, 'body' | 'transcript'>> {
  if (!detailCache.has(id)) {
    detailCache.set(id, sanityFetch<Pick<PodcastEpisode, 'body' | 'transcript'> | null>(EPISODE_DETAIL_QUERY, { id }, null).then((d) => d ?? {}));
  }
  return detailCache.get(id)!;
}

export async function getEpisodesForShow(showSlug: string) {
  return (await getEpisodes()).filter((e) => e.showSlug === showSlug);
}

export const showPath = (slug: string) => `/podcast/${slug}`;
export const episodePath = (e: Pick<PodcastEpisode, 'showSlug' | 'slug'>) => `/podcast/${e.showSlug}/${e.slug}`;

export const dateFmt = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const shortDateFmt = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function minutes(e: Pick<PodcastEpisode, 'durationSeconds'>): number | null {
  return e.durationSeconds ? Math.max(1, Math.round(e.durationSeconds / 60)) : null;
}

export function showCover(s: PodcastShow, w = 800): string | undefined {
  if (s.coverArt) return urlFor(s.coverArt).width(w).height(w).fit('crop').url();
  return s.coverArtUrl;
}

export function episodeCover(e: PodcastEpisode, show?: PodcastShow, w = 800): string | undefined {
  if (e.coverImage) return urlFor(e.coverImage).width(w).height(w).fit('crop').url();
  return e.coverImageUrl ?? (show ? showCover(show, w) : undefined);
}

/** Turns a YouTube watch / share / embed address into its embed address. */
export function youtubeEmbed(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

export const esc = (t: unknown) =>
  String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Only allow real web addresses in links that come from the CMS. */
export const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined);
