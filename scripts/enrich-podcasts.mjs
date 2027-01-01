// Copies the long-form show notes, the full transcript and the featured image for each episode from the
// old websites (Elumynt for Up Arrow, OMG Commerce for eCommerce Evolution) into the episodes already in Sanity.
//
//   npm run enrich:podcasts -- --dry-run            (preview only: changes nothing)
//   npm run enrich:podcasts                         (does it for real)
//   npm run enrich:podcasts -- --show up-arrow-podcast --limit 3
//
// How it works: it reads each site's sitemap, opens every episode page, pairs each page with the matching
// episode in Sanity (by episode number, air date and title), then fills in:
//   - Show notes (the long write-up), "What you'll learn" bullets and the full transcript
//   - The featured image (uploaded into Sanity so it is resized and served fast)
//   - Guest name, title and bio, but only where those are still empty
//   - The episode's web address (slug) is set to the same one the old website used, so old links can be redirected 1-to-1
// Episodes that already have a transcript are skipped (so your own edits are safe). Use --force to redo them.
// Safe to run again.
import { createClient } from '@sanity/client';
import { parse } from 'node-html-parser';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { htmlToPortableText, decode, guestFromTitle } from './import-podcasts.mjs';

export const SITES = {
  'up-arrow-podcast': { kind: 'elumynt', origin: 'https://www.elumynt.com', prefix: '/podcast/' },
  'ecommerce-evolution-podcast': { kind: 'omg', origin: 'https://www.omgcommerce.com', prefix: '/ecommerce-evolution-podcast/' },
};

// ---------- text helpers ----------
const clean = (s) => decode(String(s ?? '')).replace(/[\u200b\u200c\u200d\ufeff]/g, '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const textOf = (node) => clean(node.text);
const hasMedia = (node) => Boolean(node.querySelector?.('img,iframe,video,svg'));
const isBlank = (node) => !textOf(node) && !hasMedia(node);
const norm = (t) => clean(t).toLowerCase().replace(/[’']/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set(['the', 'a', 'an', 'and', 'of', 'to', 'in', 'on', 'for', 'with', 'how', 'why', 'what', 'is', 'your', 'you', 'at', 'by', 'from']);
const tokens = (t) => new Set(norm(t).split(' ').filter((w) => w && !STOP.has(w)));
export function similarity(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / (A.size + B.size - n);
}
const TIME_HEAD = /^(.{1,60}?)\s*[(\[]?((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]]?:?$/;

/** Turns the transcript paragraphs into plain text: one paragraph per speaker turn, "Name (0:15): what they said". */
const NAME_OK = /^[A-Z][\w.'’&-]*(\s+[A-Z0-9][\w.'’&-]*){0,4}$/;
const TIME_ONLY = /^[(\[]?((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]]?:?$/;
export function buildTranscript(paragraphs) {
  const out = [];
  let cur = null;
  let lastWho = '';
  const push = () => { if (cur) out.push(`${cur.who}${cur.time ? ` (${cur.time})` : ''}: ${cur.parts.join(' ')}`.replace(/:\s*$/, '')); cur = null; };
  for (const raw of paragraphs) {
    const t = clean(raw);
    if (!t) continue;
    const only = t.match(TIME_ONLY);
    if (only && lastWho) { push(); cur = { who: lastWho, time: only[1], parts: [] }; continue; }
    const m = t.match(TIME_HEAD);
    if (m && NAME_OK.test(m[1].replace(/[:\s]+$/, ''))) { push(); lastWho = m[1].replace(/[:\s]+$/, ''); cur = { who: lastWho, time: m[2], parts: [] }; continue; }
    if (cur) cur.parts.push(t);
    else out.push(t);
  }
  push();
  return out.join('\n\n');
}

// ---------- reading the page body ----------
const SKIP_TAGS = new Set(['STYLE', 'SCRIPT', 'IFRAME', 'FIGURE', 'IMG', 'NOSCRIPT']);
const contentNodes = (container) =>
  container.childNodes.filter((n) => n.nodeType === 1 && !SKIP_TAGS.has(n.tagName) && !n.getAttribute?.('data-rt-embed-type') && !isBlank(n));

const isHeadingNode = (n) => /^H[1-6]$/.test(n.tagName);
/** eBook-style label paragraphs such as "Relevant Links:" that the OMG pages use in place of real headings. */
const isLabelNode = (n) => {
  if (n.tagName !== 'P') return false;
  const t = textOf(n);
  return t.length > 2 && t.length <= 60 && /:$/.test(t) && !TIME_HEAD.test(t.replace(/:$/, '')) && !/\(\d{1,2}:\d{2}/.test(t);
};
const headingText = (n) => textOf(n).replace(/:$/, '').trim();

/** Splits the body into [{ title, nodes }] sections; the first has title null (the text before any heading). */
export function splitSections(container) {
  const sections = [{ title: null, nodes: [] }];
  let inTranscript = false;
  for (const n of contentNodes(container)) {
    if (!inTranscript && (isHeadingNode(n) || isLabelNode(n))) {
      const title = headingText(n);
      sections.push({ title, nodes: [], heading: n.tagName });
      if (/transcript/i.test(title)) inTranscript = true;
      continue;
    }
    sections[sections.length - 1].nodes.push(n);
  }
  return sections;
}

const listItems = (nodes) => nodes.flatMap((n) => (n.tagName === 'UL' || n.tagName === 'OL' ? n.querySelectorAll('li').map((li) => textOf(li)) : [])).filter(Boolean);
// Only the bare divider lines (—) are dropped. Sponsor blurbs, credits and the "past guests" list are all kept.
const DROP_LINE = /^[—–-]+$/;

/** Builds { body (Portable Text), keyTakeaways, transcript, intro } from a page's body container. */
export function readBody(container, { site }) {
  // Embedded widgets (players, "listen on" buttons) bring their own styling code; drop all of it before reading any text.
  container.querySelectorAll('style,script,noscript,iframe').forEach((e) => e.remove());
  const sections = splitSections(container);
  const blocks = [];
  let keyTakeaways = [];
  let transcript = '';
  let intro = '';
  const addHtml = (html) => blocks.push(...htmlToPortableText(String(html).replace(/[\u200b-\u200d\ufeff]/g, '')));
  const addHeading = (t) => addHtml(`<h2>${t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</h2>`);

  for (const sec of sections) {
    const title = sec.title;
    if (title === null) {
      // Text before the first heading.
      if (site === 'elumynt') {
        // Up Arrow: the guest's bio.
        intro = sec.nodes.filter((n) => n.tagName === 'P').map(textOf).filter((t) => t && !DROP_LINE.test(t) && !/[{};]\s*[.#@][\w-]+/.test(t)).join('\n\n');
      } else {
        for (const n of sec.nodes) { const t = textOf(n); if (t && !DROP_LINE.test(t)) addHtml(n.outerHTML); }
      }
      continue;
    }
    if (/transcript/i.test(title)) {
      const paras = sec.nodes.map((n) => (n.tagName === 'UL' || n.tagName === 'OL' ? listItems([n]).join(' ') : textOf(n)));
      transcript = buildTranscript(paras);
      continue;
    }
    if (/(what you.?ll learn|glimpse|inside the episode|key takeaways)/i.test(title) && listItems(sec.nodes).length) {
      keyTakeaways = listItems(sec.nodes).map((t) => t.replace(/^\(?\[?\d{1,2}:\d{2}(?::\d{2})?\)?\]?\s*[-–—:]?\s*/, '')).filter(Boolean);
      // Anything else in this section (for example the sponsor line) is kept as plain paragraphs.
      for (const n of sec.nodes) { if (n.tagName === 'UL' || n.tagName === 'OL') continue; const t = textOf(n); if (t && !DROP_LINE.test(t)) addHtml(n.outerHTML); }
      continue;
    }
    if (/^chapters/i.test(title)) {
      const lines = sec.nodes.map(textOf).filter(Boolean);
      if (!lines.length) continue;
      addHeading('Chapters');
      const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
      addHtml(`<ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`);
      continue;
    }
    const kept = sec.nodes.filter((n) => { const t = textOf(n); return t && !DROP_LINE.test(t); });
    if (!kept.length) continue;
    addHeading(title);
    for (const n of kept) addHtml(n.outerHTML);
  }
  // Safety net: never keep a paragraph that is really leftover styling code.
  const isCode = (b) => /\{[^}]*:[^}]*;[^}]*\}/.test((b.children ?? []).map((c) => c.text).join(''));
  return { body: blocks.filter((b) => !isCode(b)), keyTakeaways, transcript, intro };
}

// ---------- reading the two kinds of page ----------
const imgSrc = (img) => (img ? img.getAttribute('src') || img.getAttribute('data-src') || null : null);

export function parsePage(html, site, url) {
  const root = parse(html);
  const page = { url, slug: decodeURIComponent(String(url).split('/').filter(Boolean).pop() ?? ''), title: '', date: null, episodeNumber: null, guestName: null, guestRole: null, image: null, body: [], keyTakeaways: [], transcript: '', intro: '' };
  let container = null;
  if (site === 'elumynt') {
    page.title = textOf(root.querySelector('.blog-post-heading') ?? root.querySelector('h1,h2') ?? { text: '' });
    const d = textOf(root.querySelector('.blog-post-date') ?? { text: '' });
    page.date = d && !Number.isNaN(Date.parse(`${d} 12:00 UTC`)) ? new Date(`${d} 12:00 UTC`) : null;
    page.image = root.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? null;
    container = root.querySelector('.bpg-rich-one');
  } else {
    const hero = root.querySelector('.hero-section.podcast') ?? root;
    page.title = textOf(hero.querySelector('h3') ?? root.querySelector('title') ?? { text: '' });
    const h5 = hero.querySelectorAll('h5').map(textOf).filter(Boolean);
    const epLine = h5.find((t) => /^episode\s+\d+/i.test(t));
    if (epLine) page.episodeNumber = Number(epLine.match(/\d+/)[0]);
    const guestLine = h5.find((t) => t !== epLine);
    // Solo episodes say things like "The OMG Commerce Team" or the host's own name; those are not guests.
    if (guestLine && !/\b(team|omg commerce|elumynt|pascal)\b|^brett curry\b/i.test(guestLine)) {
      const [name, ...role] = guestLine.split(/\s+[-–—]\s+/);
      page.guestName = name.trim() || null;
      page.guestRole = role.join(' – ').trim() || null;
    }
    const d = textOf(hero.querySelector('.subtitle') ?? { text: '' });
    page.date = d && !Number.isNaN(Date.parse(`${d} 12:00 UTC`)) ? new Date(`${d} 12:00 UTC`) : null;
    page.image = imgSrc(hero.querySelector('.team__hero-img')) ?? root.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? null;
    container = root.querySelector('.article__body-rich-text');
  }
  if (page.image && page.image.startsWith('//')) page.image = `https:${page.image}`;
  if (container) Object.assign(page, readBody(container, { site }));
  if (site === 'elumynt') { page.guestBio = page.intro || null; page.guestName = guestFromTitle(page.title) || null; }
  return page;
}

// ---------- pairing pages with episodes ----------
const DAY = 24 * 3600 * 1000;
export function matchEpisode(ep, pages) {
  const when = new Date(ep.publishedAt).getTime();
  const byNumber = ep.episodeNumber != null ? pages.filter((p) => p.episodeNumber === ep.episodeNumber) : [];
  if (byNumber.length === 1) return { page: byNumber[0], how: 'episode number' };
  const near = pages.filter((p) => p.date && Math.abs(p.date.getTime() - when) <= 1.6 * DAY);
  const scored = (list) => list.map((p) => ({ p, s: similarity(ep.title, p.title) })).sort((a, b) => b.s - a.s);
  const exact = pages.find((p) => norm(p.title) && norm(p.title) === norm(ep.title));
  if (exact) return { page: exact, how: 'title' };
  if (near.length === 1) return { page: near[0], how: 'air date' };
  if (near.length > 1) { const [top] = scored(near); if (top && top.s > 0) return { page: top.p, how: 'air date and title' }; }
  const [best] = scored(pages);
  if (best && best.s >= 0.75) return { page: best.p, how: 'similar title' };
  return null;
}

// ---------- running it ----------
// A normal browser identity: some hosts answer unfamiliar scripts with a "checking your browser" page instead of the episode.
const UA = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9',
};
async function getText(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: UA });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (i === tries) { console.log(`  (could not read ${url}: ${e.message})`); return null; }
      await new Promise((r) => setTimeout(r, 600 * i));
    }
  }
  return null;
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

async function uploadImage(client, url, alt) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`image HTTP ${res.status}`);
  const type = res.headers.get('content-type') ?? '';
  if (!/^image\//.test(type)) throw new Error(`not an image (${type})`);
  const buf = Buffer.from(await res.arrayBuffer());
  const filename = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'cover').slice(0, 100);
  const asset = await client.assets.upload('image', buf, { filename, contentType: type });
  return { _type: 'image', asset: { _type: 'reference', _ref: asset._id }, alt };
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(`--${n}`);
  const val = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  const dry = flag('dry-run');
  const force = flag('force');
  const noImages = flag('no-images');
  const only = val('show');
  const limit = val('limit') ? parseInt(val('limit'), 10) : Infinity;
  const slugs = Object.keys(SITES).filter((s) => !only || s === only);
  if (!slugs.length) throw new Error(`No show called "${only}". Use ${Object.keys(SITES).join(' or ')}.`);

  const projectId = process.env.PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.PUBLIC_SANITY_DATASET || 'production';
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!projectId) throw new Error('PUBLIC_SANITY_PROJECT_ID is missing. Run with: npm run enrich:podcasts');
  if (!dry && !token) throw new Error('SANITY_WRITE_TOKEN is missing from .env. Add it, or use --dry-run to preview.');
  const client = createClient({ projectId, dataset, apiVersion: '2024-01-01', useCdn: false, token });

  const totals = { done: 0, skipped: 0, unmatched: 0 };
  for (const slug of slugs) {
    const site = SITES[slug];
    console.log(`\n=== ${slug} ===`);
    let episodes = await client.fetch(
      `*[_type=="podcastEpisode" && show._ref==$id] | order(publishedAt desc){_id,title,"slug":slug.current,publishedAt,episodeNumber,guestName,guestRole,guestBio,coverImageUrl,"hasCover":defined(coverImage.asset),"hasTranscript":defined(transcript) && transcript != ""}`,
      { id: `podcastShow-${slug}` },
    );
    console.log(`${episodes.length} episodes in Sanity.`);
    const todo = episodes.filter((e) => force || !e.hasTranscript).slice(0, limit);
    totals.skipped += episodes.length - episodes.filter((e) => force || !e.hasTranscript).length;
    if (!todo.length) { console.log('Nothing to do (every episode already has a transcript; use --force to redo).'); continue; }

    const sm = await getText(`${site.origin}/sitemap.xml`);
    if (!sm) throw new Error(`Could not read ${site.origin}/sitemap.xml`);
    const urls = [...sm.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1])
      .filter((u) => u.startsWith(site.origin + site.prefix) && u.slice((site.origin + site.prefix).length).length > 0 && !u.slice((site.origin + site.prefix).length).includes('/'));
    if (site.kind === 'elumynt') {
      // The Elumynt sitemap was last rebuilt in May, so it leaves out the newest episodes. Add every published Up Arrow
      // address (taken from the Elumynt Webflow CMS) so none are missed.
      const extra = JSON.parse(await readFile(new URL('./up-arrow-slugs.json', import.meta.url), 'utf8'));
      const before = urls.length;
      for (const sl of extra) { const u = `${site.origin}${site.prefix}${sl}`; if (!urls.includes(u)) urls.push(u); }
      if (urls.length > before) console.log(`(added ${urls.length - before} episode pages the sitemap leaves out)`);
    }
    console.log(`${urls.length} episode pages on ${site.origin}. Reading them (about a minute)...`);
    let n = 0;
    const pages = (await pool(urls, 4, async (u) => {
      const html = await getText(u);
      n++;
      if (n % 50 === 0) console.log(`  read ${n} of ${urls.length}`);
      return html ? parsePage(html, site.kind, u) : null;
    })).filter((p) => p && p.title);

    const withBody = pages.filter((p) => p.transcript || p.body.length).length;
    const withDate = pages.filter((p) => p.date || p.episodeNumber != null).length;
    console.log(`Read ${pages.length} pages: ${withDate} with a date or episode number, ${withBody} with show notes or a transcript.`);
    if (pages.length && !withDate) {
      console.log(`  Those pages did not look like episode pages. The first one was titled: "${pages[0].title}" (${pages[0].url}).`);
    }
    const used = new Set();
    for (const ep of todo) {
      const found = matchEpisode(ep, pages.filter((p) => !used.has(p.url)));
      if (!found) { totals.unmatched++; console.log(`  ? no page found for: ${ep.title}`); continue; }
      const p = found.page;
      used.add(p.url);
      const set = {};
      if (p.slug && /^[a-z0-9-]+$/i.test(p.slug) && p.slug !== ep.slug) set.slug = { _type: 'slug', current: p.slug.toLowerCase() };
      if (p.body.length) set.body = p.body;
      if (p.keyTakeaways.length) set.keyTakeaways = p.keyTakeaways;
      if (p.transcript) set.transcript = p.transcript;
      if (!ep.guestName && p.guestName) set.guestName = p.guestName;
      if (!ep.guestRole && p.guestRole) set.guestRole = p.guestRole;
      const looksLikeCode = (t) => /[{};]\s*[.#@][\w-]+/.test(t ?? '');
      if ((!ep.guestBio || looksLikeCode(ep.guestBio)) && p.guestBio) set.guestBio = p.guestBio;
      const summary = `${ep.title.slice(0, 60)} <- ${p.url.replace(site.origin, '')} (${found.how}) | notes ${p.body.length} blocks, ${p.keyTakeaways.length} bullets, transcript ${p.transcript.length} chars, image ${p.image ? 'yes' : 'NO'}`;
      if (dry) { console.log(`  ✓ ${summary}`); continue; }
      if (p.image && !noImages && !ep.hasCover) {
        try { set.coverImage = await uploadImage(client, p.image, ep.title); }
        catch (e) { console.log(`    (image upload failed: ${e.message}; using its web address instead)`); set.coverImageUrl = p.image; }
      }
      if (!Object.keys(set).length) { console.log(`  - nothing new for ${ep.title}`); continue; }
      await client.patch(ep._id).set(set).commit();
      totals.done++;
      console.log(`  ✓ ${summary}`);
    }
  }
  console.log(`\n${dry ? 'Preview finished' : 'Done'}. Updated: ${dry ? '(preview)' : totals.done}, not found on the website: ${totals.unmatched}, skipped (already done): ${totals.skipped}.`);
  if (!dry) console.log('Now start a new Vercel deployment so the site picks up the changes.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error('\nStopped:', e.message); process.exit(1); });
}
