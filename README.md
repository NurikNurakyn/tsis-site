# Personal website

A dependency-free, multilingual personal website. It contains only the confirmed KBTU education detail from the supplied brief; unspecified personal fields are empty and their sections are hidden.

## Scope

- Five content pages plus a custom 404 page.
- Kazakh, Russian, and English with same-page switching, URL persistence, and local storage.
- Light/dark themes, system-theme support, mobile navigation, reduced-motion support, and accessible form errors.
- A privacy-preserving contact form that validates locally and either submits directly to Supabase (`contact_messages` via public `anon` insert-only RLS without authentication) or falls back to a `mailto:` draft when Supabase is not configured.
- Zero build tooling, npm packages, analytics, tracking, external fonts, or stock images; uses native `fetch` against the Supabase REST API when configured, with local fallback in `js/i18n.js`.

## Run locally

Open `index.html` directly in a modern browser. No installation or build command is needed.

For HTTP testing, optionally run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Add confirmed owner content

Edit only `js/i18n.js`:

1. Put factual owner data in `SITE.profile`. Leave unknown values empty.
2. Put every visible interface translation in the `kk`, `ru`, and `en` dictionaries.
3. Use text strings for list entries, or `{ title, description, link }` objects for projects. Only add safe `https:` links.
4. Set `profile.email` to enable a prefilled mail recipient. Add absolute LinkedIn/GitHub URLs only when they are real.

Do not add names, grades, phone numbers, addresses, identification data, invented achievements, or placeholder claims.

## Connect Supabase (no authentication)

1. Open your Supabase project -> **SQL Editor** and run `supabase/schema.sql`.
   - This creates `site_profile`, `site_entries`, and `contact_messages` with Row Level Security (RLS).
   - `anon` users can read published profile/portfolio data (`SELECT`) and submit contact messages (`INSERT`) without signing in.
2. In Supabase **Project Settings -> API**, copy your **Project URL** and **anon public** key.
3. Paste them into `js/supabase-config.js`:
   ```js
   window.SUPABASE_CONFIG = {
     url: "https://YOUR_PROJECT.supabase.co",
     anonKey: "YOUR_ANON_KEY"
   };
   ```
4. Never put the `service_role` key in client-side files. If `js/supabase-config.js` is left empty, the site falls back to `js/i18n.js` and `mailto:`.

## Deploy to InfinityFree

1. Upload the entire contents of this folder into `htdocs`, including `.htaccess` and the empty `assets/img` directory if needed later.
2. Keep `index.html` directly inside `htdocs`; do not nest it in another folder unless you intentionally deploy to a subdirectory.
3. Confirm the uploaded `.htaccess` is preserved. It redirects HTTP to HTTPS, disables directory listings, and maps missing pages to `404.html`.
4. Open the site over HTTPS and test all pages and languages. The hosting account must have SSL enabled for the HTTPS redirect to work.
5. To use a custom error path in a subdirectory, adjust the leading slash in `ErrorDocument 404 /404.html` to the deployed path.

## Structure

```text
index.html                 Introduction
education.html             Confirmed KBTU education details
portfolio.html             Projects, achievements, activities, hobbies
plans.html                 Future plans
contact.html               Links, privacy, validated mail draft
404.html                   Localized not-found page
.htaccess                  HTTPS redirect and Apache protections
css/style.css              Shared responsive design and themes
js/i18n.js                 Owner data and all KK/RU/EN text
js/supabase-config.js     Supabase URL and public anon key
js/supabase.js             Public REST client (no auth required)
supabase/schema.sql        PostgreSQL tables and RLS policies
js/app.js                  Translation, theme, menu, Supabase sync, validation
assets/img/                Owner-supplied images only
docs/diagram.mmd           Mermaid component diagram
docs/language-switching.mmd Mermaid language-switch sequence
```

## Conventions

- Use semantic HTML and one `h1` per page.
- Keep page text out of HTML and JavaScript logic: reference dictionary keys with `data-i18n`, `data-i18n-aria`, or `data-i18n-placeholder`.
- Use `textContent` for dynamic content. Never inject owner or visitor input with `innerHTML`.
- Keep asset and page paths relative. External links require `noopener noreferrer`.
- Preserve Kazakh characters and UTF-8 encoding.
- Keep total JavaScript below 30 KB and avoid unused libraries.

## Acceptance criteria

1. All five content pages and the 404 page open; navigation and active states work.
2. KK/RU/EN switching works on every page without missing keys.
3. Language, title, description, and Open Graph metadata update.
4. Layouts from 320 px through desktop have no horizontal overflow.
5. The contact form validates name, email, and message with localized errors.
6. Skip link, navigation, menu, language controls, theme, and form work by keyboard.
7. No console errors or broken local links/assets occur.
8. Light, dark, and system theme preferences work.
9. Empty private/unknown owner fields stay hidden; no private data is published.
10. Relative paths work locally and `.htaccess` provides the InfinityFree HTTPS configuration.
