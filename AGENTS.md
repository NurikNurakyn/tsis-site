# Agent rules

- Keep this website static HTML5, CSS3, and vanilla JavaScript. Do not add frameworks, npm dependencies, analytics, or a required build step.
- It must work by opening `index.html` and when uploaded directly to InfinityFree `htdocs`.
- Publish only confirmed owner data from Supabase (`site_profile` / `site_entries`) or the local `SITE.profile` fallback in `js/i18n.js`. Hide empty fields. Never invent personal facts, grades, contact details, or achievements.
- Supabase integration uses public unauthenticated (`anon` key + RLS) REST calls via `fetch` in `js/supabase.js`. Never place a `service_role` key or secret in client-side files.
- All visible page text belongs in the `kk`, `ru`, and `en` dictionaries in `js/i18n.js`. HTML uses `data-i18n`, `data-i18n-aria`, and `data-i18n-placeholder`; update every language together.
- Preserve correct Kazakh orthography, UTF-8, complete translations, and browser-language fallback to Russian.
- Keep paths relative. External links (`https:` only) need `noopener noreferrer`; only safe owner-provided links are allowed.
- Use `textContent`, never `innerHTML`, for dynamic or visitor-provided content. Preserve form length checks and localized validation.
- Keep one `h1`, semantic landmarks, skip links, keyboard support, visible focus, reduced motion, WCAG AA contrast, and mobile layouts from 320 px.
- Total JavaScript must remain below 30 KB. No external assets except owner files in `assets/img`; inline SVG icons are allowed.

## File map

- `index.html`, `education.html`, `portfolio.html`, `plans.html`, `contact.html`, `404.html`: content pages.
- `css/style.css`: all shared visual design.
- `js/i18n.js`: fallback owner data and `kk`/`ru`/`en` translations.
- `js/supabase-config.js`: Supabase project URL and public `anon` key.
- `js/supabase.js`: zero-dependency public Supabase REST client (no auth required, cached reads, 8 s timeout, `https:`/email validation).
- `js/app.js`: shared behavior, language switching, theme toggle, Supabase sync, and form validation/submission.
- `supabase/schema.sql`: PostgreSQL tables (`site_profile`, `site_entries`, `contact_messages`) and RLS policies for unauthenticated public access.
- `docs/`: Mermaid architecture and language-flow diagrams.
- `.htaccess`: HTTPS redirect, 404 mapping, and Apache headers.

## Commands

No install or build commands. Open `index.html`, or run `python3 -m http.server 8000` for local HTTP testing.

## Definition of done

Verify every page, every language, metadata updates, 320 px overflow, keyboard operation, localized form errors, theme controls, console/network cleanliness, hidden empty fields, JavaScript size (< 30 KB), Supabase RLS/no-auth behavior, and HTTPS deployment configuration. Do not claim InfinityFree or a live Supabase instance was tested unless actually exercised.
