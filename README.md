# Pascal Method site

Astro (static) + Sanity (blog) + Vercel.

- `src/pages/` one file per page. Most page bodies live in `src/content/` as HTML exported from the design.
- `src/lib/site.ts` email, offices, social links, legal links.
- `src/components/Header.astro` and `Footer.astro` shared chrome. Menus are in `src/content/menus/`.
- `src/pages/blog/` is the only section fed from Sanity. Edit posts in Sanity Studio (`studio/`).
- `npm run dev` local preview, `npm run build` production build, `npm run placeholders` list unfinished text.
- See `LAUNCH-CHECKLIST.md`.
