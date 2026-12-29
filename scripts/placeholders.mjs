// Lists every "[placeholder]" still on the built site, page by page.
// Run:  npm run build && npm run placeholders
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist', import.meta.url).pathname;
const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});
let total = 0;
for (const file of walk(dist).sort()) {
  const html = readFileSync(file, 'utf8');
  if (html.length < 1500 && /http-equiv="refresh"/i.test(html)) continue; // redirect stubs
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n');
  const hits = [...text.matchAll(/\[[^\]\n]{1,80}\]/g)].map((m) => m[0]);
  if (!hits.length) continue;
  const page = '/' + relative(dist, file).replace(/index\.html$/, '').replace(/\/$/, '');
  console.log(`\n${page}  (${hits.length})`);
  for (const h of [...new Set(hits)]) console.log('   ' + h);
  total += hits.length;
}
console.log(total ? `\n${total} placeholders left.` : '\nNo placeholders left. Ready to publish.');
