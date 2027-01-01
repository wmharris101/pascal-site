# Launch checklist

Run `npm run build && npm run placeholders` any time to see what is left. When it says
"No placeholders left", the site is ready to be the public face of pascalmethod.com.

## Facts only you can supply
- Springfield, MO street address (`src/lib/site.ts`, `offices`)
- Social URLs: LinkedIn, Instagram, YouTube, TikTok, X (`src/lib/site.ts`, `social`). Empty ones are hidden.
- Privacy policy, Terms, Accessibility and Cookie pages (`src/lib/site.ts`, `legal`). Empty ones are hidden.
- Clutch profile URL (`src/lib/site.ts`, `clutchUrl`), plus the real rating and review count
- Confirm hello@pascalmethod.com is a working mailbox
- Real Apple Podcasts, Spotify and YouTube links for both shows (podcasts page and home page)
- Team photos, creative thumbnails and software screens are mock-ups in the design
- Macally "13x" case study was marked [confirm] in the design, so it is shown without the tag; verify it
- Results page headline stat says "16 published case studies" but 8 complete ones are shown; the other 8 were hidden because they still had [XX] values (QRxLabs, PetHonesty, Boom!, Wanderer Bracelets, Men's personal care brand, Search lift study, Supplement company, Mineral sunscreen brand). Add them to the CASES list in `src/pages/results/index.astro` when the numbers are in

## Tracking
- Tag Manager container GTM-MLQFLQR8 is installed on every page (`src/lib/site.ts`, `gtmId`). GA4 (G-XV2LCBQN09), Google Ads, Meta and LinkedIn are added as tags inside Tag Manager, not in code.
- Consent: managed by the CookieYes CMP template inside Tag Manager (Consent Initialization trigger). Defaults, regions and Consent Mode settings are set in that template, NOT in the site code. Never add consent defaults or the CookieYes script to `Layout.astro` (two sources of truth conflict). Add Meta/LinkedIn/Ads tags only with consent settings set in Tag Manager.
- Lead forms post to `formEndpoint` in `src/lib/site.ts`. Until that is set, forms open a pre-filled email and no `generate_lead` event is counted.
- `/thank-you` fires `generate_lead` (or `newsletter_signup`) once per submission. Use that event as the conversion trigger in Tag Manager.
- Search Console: verify the Domain property with a DNS TXT record in GoDaddy, then submit https://www.pascalmethod.com/sitemap-index.xml

## Not connected yet
- Email signup (Blog and form pages send to /contact?topic=newsletter, which opens an email)
- Contact form (opens a pre-filled email; no server)
- Careers "Apply" buttons go to /contact; no applicant system
- Podcasts, Team, Guides, Courses, Events, AI tools, PE & VC are static pages, edited in code, not in Sanity

## Placeholders still in the pages (from `npm run placeholders`)

    /ai-tools  (4)
       [Confirm data-handling policy.]
       [Data-handling and privacy statement]
       [Which AI providers are used, and under what terms]
       [Access controls and retention policy]

    /careers  (35)
       [Health &amp; retirement]
       [Add medical, dental, vision and 401(k) details.]
       [Time off]
       [Add PTO, holidays and parental leave.]
       [Hybrid &amp; remote]
       [Add how office, hybrid and remote work.]
       [Team member quote about growth and mentorship]
       [Name]
       [Team member quote about culture and support]
       [Team member quote about the people]
       [Connect to your applicant tracking system]
       [LOCATION]
       [STATUS]
       [Paid Social Strategist]
       [Growth Strategist]
       [Video Editor]
       [Confirm: a call with the hiring lead, then a working session with the team.]
       [Confirm: references, an offer, and a real onboarding plan.]
       [domain]

    /charities  (4)
       [Add a Minnesota partner from the Elumynt side, if there is one.]
       [Giving pledge]
       [Add the commitment, such as a percentage of profit or a per-client gift.]
       [Hope Community Project]

    /courses  (6)
       [TIME]

    /events  (17)
       [DEC]
       [04]
       [Speakers]
       [JAN]
       [15]
       [FEB]
       [12]
       [guest]
       [MAR]
       [XX]
       [Conference name]
       [City]
       [Speaker]
       [Add Elumynt speaking events]

    /guides  (1)
       [XX]

    /  (12)
       [period]
       [1]
       [2]
       [3]
       [XX]
       [2024]
       [2025]

    /pe-vc  (5)
       [XX]
       [3+]
       [Confirm terms.]
       [Name]
       [Operating Partner · Firm]

    /podcasts  (6)
       [X.X]
       [XXX]
       [XX]

    /results  (11)
       [One-line summary of what we changed.]
       [Paste excerpt from this Clutch review]
       [Client name]
       [Title, brand]

    /services/amazon-management  (5)
       [confirm]
       [+XX%]
       [Amazon DSP result · Boom by Cindy Joseph]
       [Amazon result to add]

    /services/cro-landing-pages  (6)
       [+XX%]
       [Conversion-rate lift · client]
       [Revenue per visitor result]
       [XX]
       [Landing pages launched · client]

    /services/email-sms-management  (6)
       [+XX%]
       [Email revenue result · client]
       [XX%]
       [Share of revenue from email &amp; SMS · client]
       [Repeat-rate lift · client]

    /services/geo  (6)
       [+XX pts]
       [Share-of-answer gain · client]
       [XX]
       [Prompts where client became the top pick]
       [+XX%]
       [AI-referred revenue result]

    /services/incrementality-testing  (4)
       [XX]
       [Tests run across clients this year]
       [$XXM]
       [Budget reallocated from test results]

    /services  (3)
       [period]

    /services/influencer-management  (6)
       [XX]
       [Creators managed · client]
       [+XX%]
       [Creator-driven revenue result]
       [XX×]
       [Return on creator spend · client]

    /services/performance-creative  (6)
       [XX]
       [Concepts produced per month]
       [+XX%]
       [Hook-rate lift · client]
       [−XX%]
       [CPA reduction from creative · client]

    /services/seo  (6)
       [+XX%]
       [Organic revenue result to add]
       [XX]
       [Top-3 rankings won · client]
       [Non-brand traffic result to add]

    /services/tiktok-affiliate-management  (6)
       [+XX%]
       [TikTok Shop GMV result · client]
       [XXX]
       [Affiliates recruited · client]
       [$XXk]
       [GMV from a single LIVE · client]

    /team  (20)
       [XX]
       [Add one line on what Jeff leads at Pascal.]
       [2024]
       [2025]
       [Confirm how you'd describe this.]
       [Health, retirement and time-off details to add.]
       [Confirm.]
       [Charities and causes the team supports.]
       [Name]
       [Open role]
       [STILLWATER, MN · HYBRID]
       [SPRINGFIELD, MO · HYBRID]
       [REMOTE · US]

    175 placeholders left.

## Review feedback (Chris Brewer, Dec 29 2026)
Full triage lives in the Project doc `claude/site-feedback-log.md`. Fixed in code: sideways scroll on phones (footer email), Offices column, analytics KPI tiles, podcast card title, brand-logo cell clipping, video-testimonial row, Clutch rating bar, footer year (2027, auto-updates), "See the creative work" link now goes to /services/performance-creative. Still waiting on inputs: every [..] placeholder (run `npm run placeholders`), real client logos, Clutch review excerpts, podcast durations, team photos, Inc. years, [period] on case-study cards, creative case studies.

## Review feedback (Brett Curry, Dec 30 2026)
Full list and status in the Project doc `claude/site-feedback-log.md` (Round 3). Done in code: new homepage order and copy, new YouTube Ads page, Paid Search updates, menu changes. Still waiting on inputs: dollar metric (`$[XX]M`), Amazon, RTIC and paid-social case studies, real brand logo files, real winning ads, Microsoft/Bing partner badge, Peter Ogden's brand colors, Inc. Best Workplaces decision for the Team and Careers pages.


## Review feedback (Brett Curry, answers of Dec 31 2026)
Details in the Project doc `claude/site-feedback-log.md` (Round 3b). Done: 12 brand logos (9 real files, 3 still typed wordmarks), Amazon and RTIC result cards, podcasts before the final CTA, Amazon page rewritten as full-channel, Springfield address, "4× Inc. Best Workplaces" on Team, Careers, menu, footer and homepage, Microsoft placeholder badge removed, Paid Search proof stat now Natural Dog Company. Still waiting on: hero `$[XX]M` (Jeff), a paid social case study and its period, logo files for OROS, LuckyScent and Live Bearded, real winning ads (Peter), Microsoft badge (Brett), Peter Ogden's colors.

## Team photos (Dec 31 2026)
- Placeholder tiles on the homepage (6), Team page (4) and Careers page (3) now use summit photos in `public/team/` (2021 river, 2023 climbing wall and workshop, 2025 birthday and meeting room, 2026 game show and ballgame).
- Assumed OK for now: get explicit OK from the people pictured before launch (William will show them once the site is up).
- Still placeholders: the three partner portraits on the Team page (Brett, William, Jeff).

## Logo swap + more team photos (Dec 31 2026)
- Old stepped-bars mark removed everywhere: home page orange CTA graphic (now circle PM mark), analytics mock-up header icon (circle P), favicon.svg / favicon.ico / apple-touch-icon.png (white circle P on cobalt).
- New files: public/brand/pm-mark-circle-{p,pm}-{black,white}.svg (designer's outlined circle marks).
- Team photos added to: Contact (beside form), Services index (band above footer CTA), Results (band above footer CTA).
- Partner headshots (Brett, William, Jeff, Chris) supplied by William and placed on /team/ (cropped 4:5 from 800x800 originals; no upscaling needed).
- After deploy: hard-refresh and check the browser-tab icon (favicons are cached aggressively; may need a private window).

## Team grid (Dec 31 2026)
- "The people on your account" grid now shows the 20 Elumynt team members (photos and titles from elumynt.com/team). William and Jeff are in the Partners row above, so they are not repeated.
- Still to add: the OMG team (waiting on the list from Brett).
- Get explicit OK from each person to appear on the new site (assumed OK for now).

## Logo grid (Dec 31 2026, 1:36 PM)
- Dropped FIXD and Live Bearded from the home logo grid; added Tumble and Helix as text marks (real logo files still needed).
- Live Bearded is still used as a case study (+78%) on Results, Services and YouTube Ads: confirm with Brett.

## Legal pages, Clutch, podcast stats (Dec 31 2026, 1:55 PM)
- NEW drafted pages (lawyer to review live): /privacy, /terms, /accessibility, /cookies. Footer links turned on in src/lib/site.ts. They name "Pascal Method LLC", Stillwater MN address, Minnesota governing law, hello@pascalmethod.com. Confirm entity name, state and the two-business-day accessibility reply promise.
- Cookie page button calls CookieYes (revisitCkyConsent). Check it opens the banner on the live site.
- Clutch: set clutchUrl to the Elumynt profile (OMG: clutch.co/profile/omg-commerce). Two placeholder reviews replaced with real OMG Clutch reviews. Review counts updated to 26 (OMG 16, Elumynt 10).
- Up Arrow: 5.0 Apple Podcasts rating, 150+ episodes (Apple 156, Listen Notes 157 as of Dec 2026).
- Careers: Glassdoor line (5.0, 17 reviews, 100% recommend). Team quotes still need real people.
- Removed the Elumynt Minnesota charity placeholder (William: charities are OMG's).

## Dec 31 (afternoon) batch
- Home analytics mock-up: contribution margin line now hovers around 28.6% with day-to-day noise; daily revenue bars show a weekly pattern plus a promo spike. Still labelled "Sample data".
- Podcasts: real Apple cover art (public/podcasts/up-arrow.jpg, ecommerce-evolution.jpg) on Home and /podcasts. Apple / Spotify / YouTube buttons now link to each show (open in a new tab).
- Results: removed the river group photo band.
- Team: 14 OMG people added as initial tiles (no headshots yet). TODO: get headshots from Brett, confirm who to show (org chart has 41 people, 25 contractors), and delete tiles marked data-needs-photo that have no photo by launch.
- TODO: eCommerce Evolution + Up Arrow episode minutes still "[XX] MIN" on some rows (ask Brett / pull from Apple).

## Jan 1, 2027: approved wording changes applied

New items to confirm before launch:
- Glynn Reid (Head of Sales, North America, Meta) quote on the Paid Social page: confirm clearance with Glynn / Meta before publishing (title taken from the 2026 deck).
- Adam Eshman quote (Home and Results): deck attributes him to Oros Apparel as Director of Marketing; confirm it is the same person as the earlier Results quote.
- "We work as an extension of your team, focused on the metrics that move your business most." now on Services, Team and Contact: confirm with Jeff and Chris that it matches client experience.
- AI tools page: "Seven tools" and "No add-on pricing" claims unverified (row #58 left unchanged).
- PE/VC page: Amazon Ads Partner badge unverified.
- Home meta description is longer than 160 characters; consider trimming.
- Ecommerce wording tab: items marked "or keep" / "ask first" were left unchanged.

## Podcasts in Sanity (Jan 1, 2027)
- New pages: /podcast/up-arrow-podcast, /podcast/ecommerce-evolution-podcast and one page per episode (/podcast/<show>/<episode-slug>). The old redirect of /podcast/<anything> to /podcasts was removed from vercel.json.
- Studio: podcastShow and podcastEpisode have new fields (guest, show notes, takeaways, audio/video, transcript). Run `npx sanity deploy` and `npx sanity schema deploy` from the studio folder after merging.
- Import: `npm run import:podcasts -- --dry-run`, then without --dry-run. Needs SANITY_WRITE_TOKEN in .env on your computer. Only adds episodes that are not in Sanity yet.
- The site reads Sanity when it builds, so redeploy on Vercel after importing or editing episodes (a Sanity webhook to a Vercel deploy hook can automate this).
- Not verified against the live feeds (no access from the build machine): feed discovery, guest-name guessing from titles, and show-note formatting. Spot-check the first few episodes.
- Episode pages do not have the sponsor block or timestamped chapters that the Elumynt / OMG pages show; those can go in the Show notes field for now.

## Long-form podcast notes, transcripts and images (Jan 1, 2027)

- [ ] `npm run enrich:podcasts -- --dry-run` (preview), then `npm run enrich:podcasts` (does it). Copies the full show notes, "what you'll learn" bullets, full transcript, guest bio and the featured image from the Elumynt site (Up Arrow) and the OMG site (eCommerce Evolution) into the episodes already in Sanity. Featured images are uploaded into Sanity. Episodes that already have a transcript are skipped (`--force` redoes them).
- [ ] After a full `npm run import:podcasts` (no `--limit`), run `npm run enrich:podcasts` again to fill in the new episodes.
- [ ] Everything on the old pages comes across, including sponsor blurbs and the "Past guests include…" list (only bare divider lines are dropped). The episode's web address is set to the old website's address, so the old sites can later redirect 1-to-1: `elumynt.com/podcast/<slug>` -> `/podcast/up-arrow-podcast/<slug>` and `omgcommerce.com/ecommerce-evolution-podcast/<slug>` -> `/podcast/ecommerce-evolution-podcast/<slug>`.
- [ ] One-time migration: once it's done, new episodes are created in the Studio and the importer/enrich scripts are no longer needed.
- [ ] Episode pages now fetch their show notes and transcript one episode at a time (see `getEpisodeDetail` in `src/lib/podcasts.ts`), so the list pages stay light with hundreds of episodes.

## Press page (Jan 1, 2027)

- [ ] New page: /press, linked from the Resources menu and the footer. It reads Press Items from Sanity (type, publication, author, summary, image, link, date). Filter buttons appear for whichever types exist (Featured, Interviews, Podcasts, Awards, Written by us).
- [ ] Studio: Press Item has new fields (Type, Author, Short summary, Image). Run `npx sanity deploy` and `npx sanity schema deploy` from the studio folder after merging.
- [ ] One-time import of the 25 linked items from the Elumynt Webflow press collection: `npm run import:press -- --dry-run`, then `npm run import:press`. Copies each item's link, date, summary and image. Safe to run again (skips items already in Sanity).
- [ ] Left out on purpose: 4 old placeholder entries in the Webflow press collections that have no link or article ("10 Golden Rules Of Personal Branding", a second copy of "The Advanced Guide to Email Marketing for Ecommerce", "2Inspire Series – Interview with William Harris", and the Spanish "Amazon reina en medio del COVID-19…"). Add the last two in the Studio if you have real links.
- [ ] Dates came from the old CMS and a few look unreliable (for example the Flowbox and FE International dates); the old page did not display them. Items with no date list last.
- [ ] Press inquiries point to hello@pascalmethod.com (SITE.email). Create a press@ alias and change it in `src/pages/press/index.astro` if wanted.
- [ ] The old Elumynt press page also showed a logo row (Forbes, Entrepreneur, Inc, Unbounce, Shopify Plus) with no linked articles. Not copied; confirm each claim before adding a "As featured in" row.
- [ ] Guest podcast appearances and other mentions of the founders go in as Press Items with Type = Podcast appearance / Interview. Nothing has been added beyond the Elumynt list yet.
