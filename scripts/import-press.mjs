// One-time import of the press items from the old Elumynt website (its Webflow "Press" collection) into Sanity.
//
//   node --env-file=.env scripts/import-press.mjs --dry-run      (shows what it would add, changes nothing)
//   node --env-file=.env scripts/import-press.mjs                (adds the items and uploads their images)
//
// Safe to run again: an item that is already in Sanity is skipped, so edits you make in the Studio are kept.
// To redo one item from scratch, delete it in the Studio and run this again.
import { createClient } from '@sanity/client';

const CDN = 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/';
const img = (file) => (file ? CDN + file : undefined);

// kind: mention = quoted or mentioned, interview, podcast, award, byline = written by us.
// Dates and links come straight from the Elumynt Webflow CMS. Where the CMS had no date it is left out,
// except Forbes, whose date is taken from its web address.
const ITEMS = [
  { slug: 'saas-leaders-share-the-best-business-advice-they-ever-received', title: 'SaaS Leaders Share the Best Business Advice They Ever Received', publication: 'Verifone (2Checkout)', kind: 'mention', date: '2022-08-10', url: 'https://blog.2checkout.com/saas-leaders-share-best-advice-they-received/', summary: "SaaS leaders share the best business advice they've ever received, offering valuable insights for success.", thumb: img('6777153fabaf249c240a3525_SaaS-Leaders-Advice-William-Harris.png'), logo: img('677715405708d9cfede12428_Verifone_2Checkout_logotype_white_rgb.svg') },
  { slug: 'meet-william-harris', title: 'Meet William Harris', publication: 'Bold Journey', kind: 'interview', date: '2024-08-08', url: 'https://boldjourney.com/meet-william-harris-2/', summary: 'We were lucky to catch up with William Harris recently and have shared our conversation below.', thumb: img('677714c6c7ad144fda55d3e7_c-1721854339474-personal_william_harris_william-harris-headshot.jpg'), logo: img('677714ce3a58eeeaa7cb8084_cropped-BoldJourney1-1.png') },
  { slug: 'how-personalization-pays-off-for-online-retailers', title: 'How personalization pays off for online retailers', publication: 'Elastic', author: 'Dan Tynan', kind: 'mention', date: '2022-08-25', url: 'https://www.elastic.co/blog/how-personalization-pays-off-for-online-retailers', summary: 'Connecting data back to customers is key to reaping a return on your technology investment.', thumb: img('677714313a58eeeaa7cb039c_post3-selects-720x420-01journey.jpg'), logo: img('67771433e3b0c43f495eec43_download%20(1).png') },
  { slug: 'e-commerce-success-40-experts-share-their-knowledge', title: 'E-commerce Success: 40+ Experts Share Their Knowledge', publication: 'FE International', author: 'Thomas Smale', kind: 'mention', date: '2016-08-08', url: 'https://feinternational.com/blog/e-commerce-success-40-experts-share-their-knowledge/', summary: 'Experts share key insights on e-commerce success, including market understanding, unique products, adaptability and branding.', thumb: img('6777132d6174cd5178173620_SaaS-1.jpg'), logo: img('677713308f6605b66a374643_fe-logo.svg') },
  { slug: 'the-most-interesting-ecommerce-experts-you-need-to-follow', title: 'The most interesting ecommerce experts you need to follow', publication: 'Gorilla360', author: 'James Dillion', kind: 'mention', date: '2017-01-12', url: 'https://gorilla360.com.au/blog/top-ecommerce-experts/', summary: 'Round up of the most influential ecommerce marketing experts in 2017.', thumb: img('67771282c316c2b127c64fd8_The-Top-35-Ecommerce-Experts-of-2016.jpg'), logo: img('6777128a52a9365739734223_logo-green-black.svg') },
  { slug: '2018-predictions-of-retail-selling', title: '2018: Predictions of Retail Selling', publication: 'ivyjordanva.com', author: 'Ivy Jordanva', kind: 'mention', date: '2018-01-31', url: 'https://ivyjordanva.com/e-commerce-in-2018-heres-what-the-experts-are-predicting/', thumb: img('6777117f52a9365739722e99_ecommerce-business-1.png') },
  // In the old CMS the thumbnail and logo were swapped on this one; fixed here.
  { slug: '10-ecommerce-marketing-experts-share-their-top-growth-strategy', title: '10 Ecommerce Marketing Experts Share Their Top Growth Strategy', publication: 'Wishpond', kind: 'mention', date: '2018-11-26', url: 'https://blog.wishpond.com/post/115675437745/ecommerce-growth-strategy', summary: 'I sought out ten of the top ecommerce experts to get their top strategies for growing an ecommerce business.', thumb: img('67771013c316c2b127c3fe3a_ecommerce-growth-strategy-header.jpg'), logo: img('67771011390c1849e7e19f9b_wishpond-logo-new.webp') },
  { slug: '11-must-have-e-commerce-email-marketing-campaigns', title: '11 Must-Have E-Commerce Email Marketing Campaigns', publication: 'Drip', author: 'Sam Thomas Davies', kind: 'mention', date: '2022-05-24', url: 'https://www.drip.com/blog/e-commerce-email-marketing', summary: "If you're like most e-commerce marketers, you're investing in email marketing. You're growing your email list, sending well-written email campaigns, and engaging return visitors with personalized onsite messages.", thumb: img('67770df0c7ad144fda4f9c2a_E-Commerce-Email-Marketing-Facebook.webp'), logo: img('67770df35526b007f5544574_drip.webp') },
  { slug: '14-ecommerce-experts-reveal-how-to-increase-online-sales', title: '14 eCommerce Experts Reveal How to Increase Online Sales', publication: 'Flowbox', kind: 'mention', date: '2017-07-20', url: 'https://getflowbox.com/blog/increase-online-sales/', summary: "Look: If you want to increase online sales, there's no one better to listen to than the top eCommerce experts.", thumb: img('67770d194e66701b998a4959_blog-featured-visuals-_38_-_1_-1-1.webp'), logo: img('67770d1fea514ccac3e90eed_flowbox-logo.svg') },
  { slug: '9-google-analytics-custom-reports-by-the-experts-and-how-to-use-them', title: '9 Google Analytics Custom Reports by the Experts (and How To Use Them)', publication: 'Shopify', kind: 'mention', date: '2017-07-03', url: 'https://www.shopify.com/sg/blog/google-analytics-custom-reports', summary: 'When you open Google Analytics, what do you feel? For many people, the answer is "overwhelmed".', thumb: img('67770bf4f3d3b303ae4a375a_Google_Analytics_Custom_Reports_62108979-aaa4-4706-9730-f265f6265880.webp'), logo: img('67770bf161f500ab4ca8cecf_download.png') },
  { slug: 'the-definitive-guide-to-facebook-advertising', title: 'The Definitive Guide to Facebook Advertising', publication: 'Oberlo', author: 'Bill Widmer', kind: 'mention', date: '2020-09-11', url: 'https://www.oberlo.com/ebooks/facebook-advertising', summary: 'When it comes to leads and sales, Facebook can be a money machine. That does not mean it will be easy.', thumb: img('67770acde285acf32a84979e_1591968425-fbadvcover-450x619.webp') },
  { slug: 'top-e-commerce-digital-marketing-experts-on-twitter-to-follow', title: 'Top E-commerce Digital Marketing Experts on Twitter To Follow', publication: 'Rocketium', author: 'Pulkit Jain', kind: 'mention', date: '2019-02-20', url: 'https://rocketium.com/academy/twitter-ecommerce-marketing-experts/', summary: 'If you run an e-commerce business or agency serving e-commerce clients, this expert list is invaluable. It covers strategies from lead generation to conversion optimization and sales.', thumb: img('67770958911a791208d25352_10-E-commerce-Digital-Marketing-Influencers-on-Twitter-1-1.png'), logo: img('6777095afd99b227a5db23d7_rocketium-2023-logo.png') },
  { slug: 'best-ecommerce-platforms-for-2018', title: 'Best eCommerce Platforms for 2018', publication: 'Zestard', author: 'Anuj Dalal', kind: 'mention', date: '2017-06-16', url: 'https://www.zestard.com/blog/best-ecommerce-platforms/', summary: 'Taking the leap into the online world of eCommerce is tricky, as you need to figure out an efficient e-commerce platform that could work for your online store.', thumb: img('677708779474d1d192cfd7ea_Best-eCommerce-Platforms-for-2018-1.jpg'), logo: img('677708797edd4ef4937bbf0f_Zestard-Technologies-dark.svg') },
  { slug: '8-crucial-things-you-better-know-about-ecommerce-marketing', title: '8 Crucial Things You Better Know About eCommerce Marketing', publication: 'PromoRepublic', author: 'Dmytro Polishchuk', kind: 'mention', date: '2021-08-02', url: 'https://promorepublic.com/en/blog/ecommerce-marketing-tips/', summary: 'It can be difficult to know which marketing platforms and strategies can really move the needle for eCommerce professionals.', thumb: img('677707de9474d1d192cf57ca_cru_ecom_gurus-1138x493.jpg'), logo: img('677707e00079d52eb13d25ad_Logo-Red-5.svg') },
  { slug: 'the-advanced-guide-to-email-marketing-for-ecommerce', title: 'The Advanced Guide to Email Marketing for Ecommerce', publication: 'Sellbrite', author: 'William Harris', kind: 'byline', date: '2018-04-30', url: 'https://www.sellbrite.com/blog/advanced-guide-email-marketing-ecommerce/', summary: 'Email is one of the most powerful channels you can leverage when it comes to communicating with and persuading the people who are ultimately going to buy products from you.', thumb: img('6777069201eeaf91d85162df_The-Advanced-Guide-to-Email-Marketing-for-Ecommerce-1024x536.png'), logo: img('6777069b6174cd51780b32f5_gd_sellbrite_logo_full_color_trim.svg') },
  { slug: 'why-migrating-to-shopify-plus-instead-of-magento-2-is-the-path-of-least-resistance', title: 'Why Migrating to Shopify Plus Instead of Magento 2 is the Path of Least Resistance (And the Path of Greatest ROI)', publication: 'Blue Stout', kind: 'mention', date: '2017-05-15', url: 'https://bluestout.com/blog/shopify-plus-ecommerce-platform/', thumb: img('67770605d5f163d1da064713_Shopify-Plus-hosting-better-than-Magento.jpg'), logo: img('67770608b84d9a2dd67db99c_Blue-Stout-logo-profile.jpg') },
  { slug: '10-proven-e-commerce-marketing-strategies-working-right-now', title: '10 proven e-commerce marketing strategies working right now', publication: 'thomasgbennett.com', author: 'Thomas G Bennett', kind: 'mention', url: 'https://thomasgbennett.com/ecommerce-marketing/', summary: 'What are the best eCommerce marketing strategies for new and established eCommerce sites?', thumb: img('677703b4df65725b36bc13ab_eCommerce-marketing.jpg') },
  { slug: 'shopify-facebook-advertising-guide', title: 'Shopify Facebook Advertising Guide', publication: 'OSI Affiliate', kind: 'mention', date: '2017-03-05', url: 'https://www.osiaffiliate.com/shopify-facebook-marketing/', summary: 'Looking to grow your Shopify store using Facebook?', thumb: img('6777016375bb3267cd7bd7b7_shopify-facebook-advertising.png') },
  { slug: 'multi-channel-attribution-know-your-audience-and-why-they-convert', title: 'Multi-Channel Attribution: Know Your Audience and Why They Convert', publication: 'Shopify Plus', author: 'Ashley R. Cummings', kind: 'mention', date: '2022-09-28', url: 'https://www.shopify.com/ca/enterprise/multi-channel-attribution', summary: "It's not what you know, but who you know. That quote is supposed to be about networking. But it's even more important to know who's converting at your ecommerce shop.", thumb: 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/65b7def2cc13ffba1a194983_ShopifyPlus_Multi_Channel_Attribution_3840x2160.png', logo: 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/65b7df0249a5a30db98d2c86_Shopify-Logo.png' },
  { slug: 'elumynt-is-ranked-12th-fastest-growing-agency-in-the-world', title: 'Elumynt is Ranked 12th Fastest Growing Agency in the World', publication: 'Adweek', kind: 'award', date: '2022-10-01', url: 'https://www.adweek.com/fastest-growing-agencies/2022/', summary: 'After weathering the pandemic-induced economic crisis of 2020, agencies experienced a new year that saw many shops…', thumb: 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/65b7de0253c3db14e2cd59fd_FG22_BG_header-1.jpg', logo: 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/65b7de06844471dcd953e592_logo-adweek.png' },
  { slug: 'employee-first-mindset-creates-growth-with-william-harris-at-elumynt', title: 'Employee First Mindset Creates Growth with William Harris at Elumynt', publication: 'Gene Hammett', author: 'Gene Hammett', kind: 'podcast', date: '2022-12-26', url: 'https://genehammett.com/950-employee-first-mindset-creates-growth-with-william-harris-at-elumynt/', summary: 'Many leaders across the world believe growth comes by putting customers first. However, fast-growth company leaders look at it another way…', thumb: 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/65b7dd7b4322fae530bf29db_2-GTT-Website-Thumbnail-7.jpg' },
  { slug: 'chat-gpt-vs-40-experts-2023-ecomm-and-retails-predictions', title: 'Chat GPT vs. 40+ experts: 2023 eComm & Retails predictions', publication: 'Omniconvert', author: 'Oana Predoiu', kind: 'mention', date: '2023-01-19', url: 'https://www.omniconvert.com/blog/2023-ecomm-retails-predictions-from-41-experts/', summary: "Your customers aren't in the best mindset right now. 2022 was an intense, hard, settling year…", thumb: 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/65b7dc4484925897c857d4f6_Frank-Feather-800x800.jpg', logo: 'https://cdn.prod.website-files.com/63da75e1ec536b89a802545a/65b7dc543e8030a881a3ac83_Group-1116.png' },
  { slug: '6-scalability-challenges-ecommerce-businesses-will-face-and-how-shopify-plus-can-help', title: '6 Scalability Challenges Ecommerce Businesses Will Face—and How Shopify Plus Can Help', publication: 'Shopify Plus', author: 'Jessica Wynne Lockhart', kind: 'mention', url: 'https://www.shopify.com/ca/enterprise/scalable-ecommerce-platform', summary: 'After queries about customization, the most common question we get asked is whether Shopify Plus is a scalable…' },
  { slug: 'e-commerce-in-2018-heres-what-the-experts-are-predicting', title: "E-Commerce In 2018: Here's What The Experts Are Predicting", publication: 'Forbes', author: 'Tom Popomaronis', kind: 'mention', date: '2017-12-15', url: 'https://www.forbes.com/sites/tompopomaronis/2017/12/15/e-commerce-in-2018-heres-what-the-experts-are-predicting/', summary: 'The retail & e-commerce landscape is shifting dramatically.' },
  { slug: 'from-magento-to-shopify-plus-how-to-move-your-money-maker-to-another-platform', title: 'From Magento to Shopify Plus: How to move your money-maker to another platform', publication: 'The Next Web', kind: 'mention', date: '2016-03-19', url: 'https://thenextweb.com/news/moving-magento-shopify-plus-complete-guide-large-retailers'},
];

const dry = process.argv.includes('--dry-run');

async function uploadImage(client, url) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get('content-type') ?? '';
  if (!/^image\//.test(type)) throw new Error(`not an image (${type})`);
  const buf = Buffer.from(await res.arrayBuffer());
  const filename = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'image').slice(0, 100);
  const asset = await client.assets.upload('image', buf, { filename, contentType: type });
  return { _type: 'image', asset: { _type: 'reference', _ref: asset._id } };
}

async function main() {
  console.log(`${ITEMS.length} press items from the Elumynt site${dry ? ' (preview, nothing is saved)' : ''}.\n`);
  if (dry) {
    for (const i of ITEMS) console.log(`  + ${i.date ?? '—'} | ${i.kind.padEnd(9)} | ${i.publication} | ${i.title}`);
    console.log('\nDone (preview). Run without --dry-run to add them.');
    return;
  }
  const projectId = process.env.PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.PUBLIC_SANITY_DATASET || 'production';
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!projectId) throw new Error('PUBLIC_SANITY_PROJECT_ID is missing. Run with: npm run import:press');
  if (!token) throw new Error('SANITY_WRITE_TOKEN is missing from .env. Add it, or use --dry-run to preview.');
  const client = createClient({ projectId, dataset, apiVersion: '2024-01-01', useCdn: false, token });

  let added = 0, skipped = 0, imageFailures = 0;
  for (const i of ITEMS) {
    const _id = `pressItem-${i.slug}`.slice(0, 120);
    if (await client.getDocument(_id)) {
      skipped++;
      console.log(`  = already there: ${i.title}`);
      continue;
    }
    const doc = {
      _id,
      _type: 'pressItem',
      title: i.title,
      kind: i.kind,
      publication: i.publication,
      externalUrl: i.url,
    };
    if (i.author) doc.author = i.author;
    if (i.summary) doc.summary = i.summary;
    if (i.date) doc.publishedAt = i.date;
    for (const [field, url] of [['thumbnail', i.thumb], ['publisherLogo', i.logo]]) {
      if (!url) continue;
      try {
        doc[field] = await uploadImage(client, url);
      } catch (e) {
        imageFailures++;
        console.log(`    (could not copy the ${field === 'thumbnail' ? 'image' : 'logo'} for "${i.title}": ${e.message})`);
      }
    }
    await client.createIfNotExists(doc);
    added++;
    console.log(`  + added: ${i.title}`);
  }
  console.log(`\nDone. Added: ${added}, already there: ${skipped}${imageFailures ? `, images that could not be copied: ${imageFailures}` : ''}.`);
  console.log('Now start a new Vercel deployment so the Press page shows the items.');
}

main().catch((e) => {
  console.error('\nStopped:', e.message);
  process.exit(1);
});
