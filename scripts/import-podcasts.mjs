// Pulls podcast episodes from each show's RSS feed into Sanity.
//
//   node --env-file=.env scripts/import-podcasts.mjs --dry-run          (shows what it would add, changes nothing)
//   node --env-file=.env scripts/import-podcasts.mjs                    (adds new episodes for both shows)
//   node --env-file=.env scripts/import-podcasts.mjs --show up-arrow-podcast --limit 5
//
// Safe to run again and again: it only ADDS episodes that are not in Sanity yet (matched by the feed's
// episode ID). It never overwrites an episode, so edits you make in the Studio are kept.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient } from '@sanity/client';
import { XMLParser } from 'fast-xml-parser';

// ---------- settings ----------
export const SHOWS = [
  {
    slug: 'ecommerce-evolution-podcast',
    title: 'eCommerce Evolution',
    appleId: '1199607462',
    hostName: 'Brett Curry',
    tagline: "What's new and what's next in ecommerce.",
    description: "Fresh interviews with the merchants, vendors and experts shaping ecommerce: what's new and what's next. Hosted by Brett Curry.",
    coverArtUrl: '/podcasts/ecommerce-evolution.jpg',
    order: 1,
    listenLinks: [
      { platform: 'Apple Podcasts', url: 'https://podcasts.apple.com/us/podcast/ecommerce-evolution/id1199607462' },
      { platform: 'Spotify', url: 'https://open.spotify.com/show/08Tj0iGXFHuzakEDlaFpfi' },
      { platform: 'YouTube', url: 'https://www.youtube.com/playlist?list=PLyhZzeaFTzwOqbOUL_Z_2pJ7MwWrHMGQC' },
    ],
  },
  {
    slug: 'up-arrow-podcast',
    title: 'Up Arrow Podcast',
    appleId: '1686736096',
    hostName: 'William Harris',
    tagline: 'Founders, operators and investors on growing a business and its profit.',
    description: 'Founders, operators and investors share what it takes to grow a business and its profit to the next level. Hosted by William Harris.',
    coverArtUrl: '/podcasts/up-arrow.jpg',
    order: 2,
    listenLinks: [
      { platform: 'Apple Podcasts', url: 'https://podcasts.apple.com/us/podcast/up-arrow-podcast/id1686736096' },
      { platform: 'Spotify', url: 'https://open.spotify.com/show/3VOqxnoXRyNNq1nsvL3P24' },
      { platform: 'YouTube', url: 'https://www.youtube.com/channel/UCrGSAXmgmMtYux-uSgsvTaA' },
    ],
  },
];

// ---------- small helpers ----------
const sha = (s) => createHash('sha1').update(String(s)).digest('hex');
const key = () => Math.random().toString(36).slice(2, 12);
export const slugify = (t) =>
  String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 96).replace(/-+$/g, '');

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
export const decode = (s) =>
  String(s).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });

const URL_RE = /(https?:\/\/[^\s<>"')\]]+[^\s<>"')\].,;:!?])/g;

// Splits plain text into spans, turning bare web addresses into links.
function spansFromText(text, marks, markDefs) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    if (m.index > last) out.push({ _type: 'span', _key: key(), text: text.slice(last, m.index), marks: [...marks] });
    const k = key();
    markDefs.push({ _key: k, _type: 'link', href: m[0] });
    out.push({ _type: 'span', _key: key(), text: m[0], marks: [...marks, k] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ _type: 'span', _key: key(), text: text.slice(last), marks: [...marks] });
  return out;
}

/** Show notes (HTML or plain text) to Portable Text: paragraphs, bullet lists, links, bold and italic. */
export function htmlToPortableText(input) {
  if (!input) return [];
  let html = String(input).replace(/\r\n?/g, '\n');
  const hasTags = /<\/?(p|br|ul|ol|li|a|strong|b|em|i|h[1-6]|div)\b/i.test(html);
  if (!hasTags) {
    html = html.split(/\n\s*\n/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  }
  const blocks = [];
  let cur = null; // { style, listItem, children, markDefs }
  let marks = []; // active mark keys or decorator names
  let listType = null;
  const open = (style = 'normal', listItem) => {
    flush();
    cur = { style, listItem, children: [], markDefs: [] };
  };
  const flush = () => {
    if (!cur) return;
    const kids = cur.children.filter((c) => c.text !== '');
    const text = kids.map((k) => k.text).join('').trim();
    if (text) {
      // trim edges
      kids[0].text = kids[0].text.replace(/^\s+/, '');
      kids[kids.length - 1].text = kids[kids.length - 1].text.replace(/\s+$/, '');
      blocks.push({
        _type: 'block',
        _key: key(),
        style: cur.style,
        ...(cur.listItem ? { listItem: cur.listItem, level: 1 } : {}),
        children: kids,
        markDefs: cur.markDefs,
      });
    }
    cur = null;
  };
  const ensure = () => { if (!cur) open('normal'); };
  const linkStack = [];

  for (const tok of html.match(/<\/?[a-z][^>]*>|[^<]+|</gi) ?? []) {
    if (tok[0] !== '<' || tok === '<') {
      const txt = decode(tok.replace(/\s+/g, ' '));
      if (!txt.trim() && !cur) continue;
      ensure();
      if (linkStack.length) cur.children.push({ _type: 'span', _key: key(), text: txt, marks: [...marks] });
      else cur.children.push(...spansFromText(txt, marks, cur.markDefs));
      continue;
    }
    const m = tok.match(/^<(\/?)([a-z0-9]+)([^>]*)>/i);
    if (!m) continue;
    const closing = m[1] === '/';
    const name = m[2].toLowerCase();
    const attrs = m[3];
    if (name === 'p' || name === 'div') { closing ? flush() : open('normal'); }
    else if (/^h[1-6]$/.test(name)) { closing ? flush() : open(name === 'h1' || name === 'h2' ? 'h2' : 'h3'); }
    else if (name === 'ul' || name === 'ol') { flush(); listType = closing ? null : name === 'ul' ? 'bullet' : 'number'; }
    else if (name === 'li') { closing ? flush() : open('normal', listType ?? 'bullet'); }
    else if (name === 'br') { ensure(); cur.children.push({ _type: 'span', _key: key(), text: '\n', marks: [...marks] }); }
    else if (name === 'strong' || name === 'b') { closing ? (marks = marks.filter((x, i, a) => !(x === 'strong' && i === a.lastIndexOf('strong')))) : marks.push('strong'); }
    else if (name === 'em' || name === 'i') { closing ? (marks = marks.filter((x, i, a) => !(x === 'em' && i === a.lastIndexOf('em')))) : marks.push('em'); }
    else if (name === 'a') {
      if (closing) { const k = linkStack.pop(); marks = marks.filter((x) => x !== k); }
      else {
        const href = (attrs.match(/href\s*=\s*"([^"]*)"/i) ?? attrs.match(/href\s*=\s*'([^']*)'/i) ?? [])[1];
        if (href && /^https?:\/\//i.test(decode(href))) {
          ensure();
          const k = key();
          cur.markDefs.push({ _key: k, _type: 'link', href: decode(href) });
          marks.push(k); linkStack.push(k);
        } else linkStack.push('__none__');
      }
    }
  }
  flush();
  // "\n" spans from <br> inside a paragraph are fine; drop blocks that are only whitespace
  return blocks;
}

export const plainText = (blocks) => blocks.map((b) => b.children.map((c) => c.text).join('')).join('\n\n');

/** First paragraph, cut at a sentence end when it runs long. */
export function summaryFrom(blocks) {
  const first = blocks.find((b) => !b.listItem);
  if (!first) return '';
  const t = first.children.map((c) => c.text).join('').replace(/\s+/g, ' ').trim();
  if (t.length <= 320) return t;
  const cut = t.slice(0, 320);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 120 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…';
}

export function parseDuration(d) {
  if (d == null || d === '') return undefined;
  const s = String(d).trim();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  const p = s.split(':').map(Number);
  if (p.some((n) => !Number.isFinite(n))) return undefined;
  return p.reduce((a, n) => a * 60 + n, 0);
}

/** "… With Stephanie Pugliese" at the end of a title gives the guest's name. Only when it looks like a name. */
export function guestFromTitle(title) {
  const m = String(title).match(/\s(?:with|w\/)\s+([A-Z][\p{L}.'’-]+(?:\s+[A-Z][\p{L}.'’-]+){0,3})\s*$/iu);
  if (!m) return undefined;
  const name = m[1].trim();
  return /^[A-Z]/.test(name) && name.split(/\s+/).length >= 2 ? name : undefined;
}

const asText = (v) => (v == null ? '' : typeof v === 'object' ? (v['#text'] ?? '') : String(v));
const asArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

export function parseFeed(xml) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', textNodeName: '#text', processEntities: true, trimValues: true, cdataPropName: false });
  const doc = parser.parse(xml);
  const channel = doc?.rss?.channel;
  if (!channel) throw new Error('That does not look like a podcast feed (no <channel>).');
  return {
    image: channel['itunes:image']?.['@_href'] ?? asText(channel.image?.url) ?? undefined,
    items: asArray(channel.item).map((it) => {
      const html = asText(it['content:encoded']) || asText(it.description) || asText(it['itunes:summary']);
      return {
        guid: asText(it.guid) || asText(it.link) || asText(it.title),
        title: decode(asText(it.title)).replace(/\s+/g, ' ').trim(),
        pubDate: asText(it.pubDate),
        html,
        episode: it['itunes:episode'] != null ? parseInt(asText(it['itunes:episode']), 10) : undefined,
        duration: asText(it['itunes:duration']),
        image: it['itunes:image']?.['@_href'],
        audio: it.enclosure?.['@_url'],
        type: asText(it['itunes:episodeType']),
      };
    }),
  };
}

/** Feed item to a Sanity document. */
export function toDocument(show, item, slugsTaken) {
  const body = htmlToPortableText(item.html);
  const date = new Date(item.pubDate);
  const numFromTitle = item.title.match(/^(?:episode|ep\.?)\s*#?(\d+)\b/i)?.[1];
  let slug = slugify(item.title) || `episode-${sha(item.guid).slice(0, 8)}`;
  if (slugsTaken.has(slug)) slug = `${slug.slice(0, 80)}-${sha(item.guid).slice(0, 6)}`;
  slugsTaken.add(slug);
  const guest = guestFromTitle(item.title);
  const seconds = parseDuration(item.duration);
  return {
    _id: `podcastEpisode-${show.slug}-${sha(item.guid).slice(0, 14)}`,
    _type: 'podcastEpisode',
    title: item.title,
    slug: { _type: 'slug', current: slug },
    show: { _type: 'reference', _ref: `podcastShow-${show.slug}` },
    ...(item.episode && item.type !== 'trailer' ? { episodeNumber: item.episode } : numFromTitle ? { episodeNumber: Number(numFromTitle) } : {}),
    publishedAt: Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString(),
    description: summaryFrom(body),
    ...(item.image ? { coverImageUrl: item.image } : {}),
    ...(item.audio ? { audioUrl: item.audio } : {}),
    ...(seconds ? { durationSeconds: seconds } : {}),
    ...(guest ? { guestName: guest } : {}),
    body,
    externalId: item.guid,
  };
}

export const showDocument = (show) => ({
  _id: `podcastShow-${show.slug}`,
  _type: 'podcastShow',
  title: show.title,
  slug: { _type: 'slug', current: show.slug },
  hostName: show.hostName,
  tagline: show.tagline,
  description: show.description,
  coverArtUrl: show.coverArtUrl,
  listenLinks: show.listenLinks.map((l) => ({ _type: 'listenLink', _key: key(), ...l })),
  order: show.order,
});

// ---------- running it ----------
async function loadXml(ref) {
  if (!/^https?:\/\//i.test(ref)) return readFile(ref, 'utf8');
  const res = await fetch(ref, { headers: { 'user-agent': 'pascal-site-podcast-import/1.0' } });
  if (!res.ok) throw new Error(`Could not download ${ref}: HTTP ${res.status}`);
  return res.text();
}

async function feedUrlFor(show, client, override) {
  if (override) return override;
  if (client) {
    const fromSanity = await client.fetch(`*[_type=="podcastShow" && slug.current==$s][0].rssFeedUrl`, { s: show.slug });
    if (fromSanity) return fromSanity;
  }
  const res = await fetch(`https://itunes.apple.com/lookup?id=${show.appleId}&entity=podcast`);
  if (!res.ok) throw new Error(`Apple lookup failed (HTTP ${res.status}).`);
  const json = await res.json();
  const url = json.results?.[0]?.feedUrl;
  if (!url) throw new Error(`Apple did not return a feed address for ${show.title}. Paste it into the show's "RSS feed URL" field in the Studio, or pass --feed <address>.`);
  return url;
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(`--${n}`);
  const val = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  const dry = flag('dry-run');
  const only = val('show');
  const limit = val('limit') ? parseInt(val('limit'), 10) : Infinity;
  const feedOverride = val('feed');
  const shows = SHOWS.filter((s) => !only || s.slug === only);
  if (!shows.length) throw new Error(`No show called "${only}". Use ${SHOWS.map((s) => s.slug).join(' or ')}.`);

  const projectId = process.env.PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.PUBLIC_SANITY_DATASET || 'production';
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!projectId) throw new Error('PUBLIC_SANITY_PROJECT_ID is missing. Run with: node --env-file=.env scripts/import-podcasts.mjs');
  if (!dry && !token) throw new Error('SANITY_WRITE_TOKEN is missing from .env. Add it (see the steps), or use --dry-run to preview.');
  const client = createClient({ projectId, dataset, apiVersion: '2024-01-01', useCdn: false, token });

  for (const show of shows) {
    console.log(`\n=== ${show.title} ===`);
    const url = await feedUrlFor(show, client, shows.length === 1 ? feedOverride : undefined);
    console.log(`Feed: ${url}`);
    const feed = parseFeed(await loadXml(url));
    const taken = new Set(
      await client.fetch(`*[_type=="podcastEpisode" && show._ref==$id].slug.current`, { id: `podcastShow-${show.slug}` }).catch(() => []),
    );
    const items = feed.items.filter((i) => i.title && i.guid).slice(0, limit);
    const existing = new Set(await client.fetch(`*[_type=="podcastEpisode" && show._ref==$id].externalId`, { id: `podcastShow-${show.slug}` }).catch(() => []));
    const fresh = items.filter((i) => !existing.has(i.guid));
    const docs = fresh.map((i) => toDocument(show, i, taken));
    console.log(`${items.length} episodes in the feed, ${items.length - fresh.length} already in Sanity, ${docs.length} to add.`);
    if (dry) {
      for (const d of docs.slice(0, 5)) console.log(`  + ${d.episodeNumber ?? '-'} | ${d.publishedAt.slice(0, 10)} | ${d.title} | guest: ${d.guestName ?? '?'} | /podcast/${show.slug}/${d.slug.current}`);
      if (docs.length > 5) console.log(`  … and ${docs.length - 5} more`);
      continue;
    }
    let tx = client.transaction().createIfNotExists(showDocument(show));
    await tx.commit();
    for (let i = 0; i < docs.length; i += 25) {
      const t = client.transaction();
      docs.slice(i, i + 25).forEach((d) => t.createIfNotExists(d));
      await t.commit();
      console.log(`  added ${Math.min(i + 25, docs.length)} of ${docs.length}`);
    }
  }
  console.log('\nDone. Rebuild the site (a new Vercel deployment) to show the new episodes.');
}

import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error('\nImport stopped:', e.message); process.exit(1); });
}
