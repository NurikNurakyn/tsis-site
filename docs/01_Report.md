# TSIS #01 — Software Engineering Report: Personal Website

> **Honesty & Verification Notice:** Automated static checks and mocked Node unit checks listed in Section 6 were executed against the repository files. Live browser rendering, 320 px mobile layout, keyboard/screen-reader testing, peer user testing, live Supabase queries, and InfinityFree HTTPS deployment **have not been executed** and are explicitly marked `[PENDING VERIFICATION]`.

---

## T1. Requirements Baseline and Agile Plan

### 1.1 Project Scope, Audience, Goals, Constraints, Risks, and Exclusions
- **Target Audience:** Course instructors/TAs (KBTU), potential internship recruiters, and peers reviewing academic background and projects.
- **User Goals:**
  - Read verified KBTU education details, portfolio entries, and future plans in Kazakh, Russian, or English.
  - Switch languages and light/dark themes without losing page context.
  - Contact the site owner safely without exposing private personal data.
- **Scope:** 5 static content pages (`index.html`, `education.html`, `portfolio.html`, `plans.html`, `contact.html`) + localized `404.html`, backed optionally by unauthenticated Supabase PostgreSQL REST API (`anon` + RLS) with local `js/i18n.js` / `mailto:` fallback.
- **Constraints:** Zero paid hosting/domains (InfinityFree free tier), zero paid AI subscriptions, UTF-8 encoding with full Kazakh Cyrillic support, responsive from 320 px to desktop, no build step or npm runtime dependencies in the deployed bundle, total JS < 30 KB.
- **Risks:** Free-tier hosting SSL/`.htaccess` quirks; unconfigured or misconfigured Supabase RLS policies; incomplete or inconsistent KK/RU/EN translations; accidental publication of private data.
- **Exclusions:** User authentication/login (not needed for public portfolio; `anon` RLS used instead), private documents/grades/phone/address, third-party analytics/trackers.

### 1.2 Functional Requirements
| ID | Requirement |
| :--- | :--- |
| **FR-01** | The Home page (`index.html`) shall present a short introduction, KBTU affiliation, and navigation cards to all main sections. |
| **FR-02** | Every page shall provide a language switcher (`KK`, `RU`, `EN`) that updates all visible text, `html[lang]`, `<title>`, and meta/Open Graph tags on the same page. |
| **FR-03** | The Education page (`education.html`) shall display KBTU, major, study year, previous high school, and completed subjects, hiding empty optional fields. |
| **FR-04** | The Portfolio page (`portfolio.html`) shall display projects (with `https:` links only), achievements, extracurriculars, and hobbies, showing an empty state if none exist. |
| **FR-05** | The Plans page (`plans.html`) shall display future study or career plans or an explicit empty state when unpublished. |
| **FR-06** | The Contact page (`contact.html`) shall display public professional links (`email`, `linkedin`, `github`), a privacy notice, and a validated contact form. |
| **FR-07** | When `js/supabase-config.js` is configured, the site shall fetch `site_profile` and `site_entries` without authentication (`anon` RLS) and submit contact messages to `contact_messages`. |
| **FR-08** | When Supabase is not configured, the site shall fall back to local `SITE.profile` in `js/i18n.js` and a `mailto:` draft on form submission. |
| **FR-09** | Every page shall provide a light/dark theme toggle respecting `prefers-color-scheme` and persisting preference in `localStorage`. |
| **FR-10** | Missing routes shall render a localized `404.html` page via `.htaccess`. |

### 1.3 Non-Functional Requirements
| ID | Category | Requirement |
| :--- | :--- | :--- |
| **NFR-01** | Responsiveness | All pages shall render without horizontal overflow from `320 px` to desktop viewports. |
| **NFR-02** | Usability | Language and theme preferences shall persist across page navigation via `localStorage` and `?lang=` URL parameter. |
| **NFR-03** | Accessibility | All pages shall include a skip link, one `<h1>`, semantic landmarks, visible focus outlines, `aria-current="page"`, and `prefers-reduced-motion` support. |
| **NFR-04** | Privacy | No analytics, tracking cookies, home address, phone number, grades, or ID documents shall be stored or published. |
| **NFR-05** | Security | Dynamic DOM rendering shall use `textContent` (never `innerHTML`), external links shall enforce `https:` + `rel="noopener noreferrer"`, and `.htaccess` shall redirect HTTP to HTTPS. |
| **NFR-06** | Performance | Zero external runtime libraries or fonts; total JS < 30 KB; Supabase reads cached per session across language switches. |
| **NFR-07** | Maintainability | Content/translations (`js/i18n.js`), config (`js/supabase-config.js`), data access (`js/supabase.js`), and UI logic (`js/app.js`) shall remain cleanly separated. |

### 1.4 User Stories & Acceptance Criteria
- **US-01 (Language Switching):** As a visitor, I want to switch between KK, RU, and EN on any page so I can read in my preferred language without losing my place.
  - **AC-01:** Given any page is open, when I click `KK`, `RU`, or `EN`, then all UI labels, dynamic content, `html[lang]`, `<title>`, and `?lang=` update without page reload.
- **US-02 (Education Overview):** As a reviewer, I want to view the student's KBTU major, previous school, and completed subjects so I can evaluate their academic background.
  - **AC-02:** Given `education.html` is loaded, when `major`/`year`/`school`/`subjects` exist, then they render clearly; when empty, their rows stay hidden.
- **US-03 (Portfolio & Links):** As a recruiter, I want to inspect projects and achievements with safe external links.
  - **AC-03:** Given `portfolio.html` is loaded, when entries exist in Supabase or `i18n.js`, then `https:` links open in a new tab with `noopener noreferrer` and non-`https:` links are stripped.
- **US-04 (No-Auth Contact Submission):** As a visitor, I want to send a message without creating an account.
  - **AC-04:** Given valid name (2–80 chars), email, and message (10–1500 chars) on `contact.html`, when I submit with Supabase configured, then the message is inserted into `contact_messages` via `anon` RLS and a localized confirmation is shown.
- **US-05 (Form Validation):** As a visitor, I want clear localized error messages if I enter invalid data.
  - **AC-05:** Given an empty or invalid field on `contact.html`, when I blur or submit, then `aria-invalid="true"` and a localized error in the active language appear.
- **US-06 (Keyboard & Mobile Navigation):** As a mobile or keyboard user, I want to open/close the navigation menu and toggle themes easily.
  - **AC-06:** Given a viewport <= 60 rem, when I activate `.menu-toggle` or press `Escape`, then `aria-expanded` and `aria-label` update and focus returns cleanly.
- **US-07 (Graceful Fallback):** As a visitor, I want the site to remain usable even if Supabase is unconfigured or offline.
  - **AC-07:** Given empty `js/supabase-config.js` or a network timeout (8 s), then the site displays local `SITE.profile` data and falls back to `mailto:`.

### 1.5 Prioritized Agile Backlog & Iterations
| Backlog ID | Item | Priority | Iteration | Status |
| :--- | :--- | :--- | :--- | :--- |
| **BL-01** | Core 5-page semantic HTML, CSS themes, KK/RU/EN i18n, `404.html`, `.htaccess` | High | Iteration 1 | Done (base landing) |
| **BL-02** | Supabase schema (`site_profile`, `site_entries`, `contact_messages`) + no-auth RLS | High | Iteration 2 | Done |
| **BL-03** | Zero-dependency REST client (`js/supabase.js`) + `app.js` integration & fallback | High | Iteration 2 | Done |
| **BL-04** | Audit & Senior Review fixes (status re-translation, `aria-label` sync, caching, 8 s timeout, email validation) | Medium | Iteration 2 | Done |
| **BL-05** | Populate real owner data in Supabase/i18n, live InfinityFree deploy & manual testing | High | Iteration 3 | `[PENDING VERIFICATION]` |

**Teacher Checkpoint Change Log Template:**
- *Checkpoint #01 (Requirements):* `[Record teacher feedback & date]`
- *Checkpoint #02 (Design):* `[Record teacher feedback & date]`
- *Checkpoint #03 (Prototype):* `[Record teacher feedback & date]`
- *Checkpoint #04 (Quality):* `[Record teacher feedback & date]`
- *Checkpoint #05 (Launch):* `[Record teacher feedback & date]`

---

## T2. Content, Privacy and Ethical Review

### 2.1 Multilingual Content Inventory & Asset Ownership
| Item | KK / RU / EN Source | Owner / License |
| :--- | :--- | :--- |
| UI strings, headings, errors, metadata | `js/i18n.js` | Student-authored |
| Dynamic profile & portfolio entries | Supabase `site_profile` & `site_entries` (or `SITE.profile`) | Student-owned |
| Brand mark & sun/moon SVG icons | Inline SVG in HTML & `assets/img/favicon.svg` | Student/original inline SVG (no stock images) |
| External links (`linkedin`, `github`, project URLs) | Owner-supplied `https:` URLs only | Owner-verified |

### 2.2 Personal Data Classification
| Data Field | Classification | Handling |
| :--- | :--- | :--- |
| University (KBTU), major, study year, projects, achievements, hobbies, plans | **Public** | Published via `site_profile` / `site_entries` |
| Previous high school, public GitHub/LinkedIn, public contact email | **Public (Optional)** | Hidden automatically if left empty |
| Visitor contact form submission (`sender_name`, `sender_email`, `message`) | **Private (Write-only)** | `INSERT`-only RLS for `anon`; unreadable by other visitors |
| Home address, phone number, IIN/ID documents, academic grades/transcripts | **Omitted** | Strictly excluded from repo and database |

### 2.3 Privacy & Ethical Risk Assessment
1. **Oversharing:** Mitigated by excluding grades, phone numbers, addresses, and hiding empty optional fields.
2. **Copyright:** Mitigated by using zero stock photos, zero third-party UI kits, and original inline SVGs.
3. **False Claims:** Mitigated by keeping unspecified fields empty in `SITE.profile` and `site_entries` until the student enters truthful facts.
4. **Bias / Errors in Generated Text:** All KK, RU, and EN strings were inspected for parity; student must review final Kazakh/Russian phrasing for natural tone.
5. **Account & API Security:** Only the public Supabase `anon` key is placed in `js/supabase-config.js`; `service_role` is never exposed; RLS restricts `anon` to `SELECT` on published content and `INSERT` on `contact_messages`.

---

## T3. Software Design and UML Models

### 3.1 Sitemap & Low-Fidelity Wireframes
**Sitemap:**
```text
index.html (Home)
├── education.html (KBTU, Major, Year, School, Subjects)
├── portfolio.html (Projects, Achievements, Extracurriculars, Hobbies)
├── plans.html (Future Study & Career Plans)
├── contact.html (Links, Privacy Notice, Contact Form)
└── 404.html (Localized Not-Found Page)
```

**Desktop Wireframe (`> 60 rem`):**
```text
+-------------------------------------------------------------------+
| [Logo] Site   Home  Education  Portfolio  Plans  Contact  [KK|RU|EN] [Theme] |
+-------------------------------------------------------------------+
| Eyebrow / H1 Headline (Left)       | KBTU University Card (Right) |
| Short Lead Introduction            |                              |
+------------------------------------+------------------------------+
| [01 Education Card]                | [02 Portfolio Card]          |
| [03 Plans Card]                    | [04 Contact Card]            |
+------------------------------------+------------------------------+
| Footer: No tracking · No data storage                             |
+-------------------------------------------------------------------+
```

**Mobile Wireframe (`320 px – 36 rem`):**
```text
+-----------------------------------+
| [Logo]  [Menu]  [KK|RU|EN] [Theme]|
+-----------------------------------+
| (Collapsible Nav Links when open) |
+-----------------------------------+
| Eyebrow / H1 Headline             |
| Lead Introduction                 |
| [KBTU Card]                       |
| [01 Education Card]               |
| [02 Portfolio Card]               |
| [03 Plans Card]                   |
| [04 Contact Card]                 |
+-----------------------------------+
| Footer                            |
+-----------------------------------+
```

### 3.2 Editable UML / Mermaid Sources
- **Component & Architecture Diagram:** `docs/diagram.mmd`
- **Language-Switching Sequence Diagram:** `docs/language-switching.mmd`
- **Supabase Data & Contact Sequence Diagram:** `docs/supabase-flow.mmd`

### 3.3 Architecture, Navigation, i18n, and Storage
- **Architecture:** Multi-page static HTML5 + shared `css/style.css` + modular vanilla JS (`i18n.js` -> `supabase-config.js` -> `supabase.js` -> `app.js`).
- **Language Switching:** Reads `?lang=` -> `localStorage['site-lang']` -> `navigator.language` -> `'ru'`. Updates DOM via `data-i18n*` attributes and projects cached Supabase rows for the active language without reloading.
- **Storage:** `localStorage` stores only UI preferences (`site-lang`, `site-theme`). Supabase PostgreSQL stores public portfolio data and visitor contact submissions.

### 3.4 Design Decisions & Trade-Offs
1. **Native `fetch` REST client vs. `@supabase/supabase-js` CDN/npm bundle:**
   - *Decision:* Custom 3.5 KB `js/supabase.js` using `fetch` + `AbortController`.
   - *Trade-off:* No realtime subscriptions or auth helpers needed (since auth is intentionally omitted), in exchange for zero external dependencies, < 30 KB total JS, and instant compatibility with InfinityFree static hosting.
2. **Row Level Security (`anon` read + insert-only) vs. Custom PHP/Node Backend:**
   - *Decision:* PostgreSQL RLS policies directly on `site_profile`, `site_entries`, and `contact_messages`.
   - *Trade-off:* Eliminates maintaining server code on InfinityFree while keeping contact submissions write-only; requires careful RLS configuration in Supabase SQL Editor.
3. **Graceful Local Fallback (`i18n.js` + `mailto:`) vs. Hard Dependency on Supabase:**
   - *Decision:* Site renders `SITE.profile` and `mailto:` whenever `supabase-config.js` is empty or unreachable.
   - *Trade-off:* Slightly more branching in `app.js`, but guarantees `file://` local testing and offline resilience.

---

## T4. Vibe-Coded Implementation & T5. Multilingual / Accessible Experience
- Semantic HTML5 (`<header>`, `<nav>`, `<main>`, `<section>`, `<aside>`, `<footer>`), one `<h1>` per page, UTF-8 encoding (`@charset "UTF-8"` and `<meta charset="utf-8">`), Kazakh/Russian/English completeness verified via automated parity check.
- `README.md` and `AGENTS.md` updated to match the actual codebase.

---

## T6. Testing, Security, and Requirements Traceability Matrix

> **Legend:** `PASS (Automated)` = executed in this session on local files/Node. `PENDING (Manual/Live)` = must be executed by the student in a real browser and on the deployed InfinityFree + Supabase environment.

| Test ID | AC / Req | Test Scenario | Expected Result | Status / Evidence |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | FR-01, FR-10 | All 6 HTML pages & local `src`/`href` assets resolve | Zero broken local links/assets | `PASS (Automated)` — `Missing refs: []` across all 6 HTML files |
| **TC-02** | NFR-03 | Single `<h1>` and zero duplicate `id` attributes per page | `h1=1`, `dup_ids=[]` on all 6 pages | `PASS (Automated)` — verified on all 6 HTML files |
| **TC-03** | FR-02, AC-01 | `KK`/`RU`/`EN` key parity across all `data-i18n*` attributes | Zero missing or empty keys | `PASS (Automated)` — `parityIssues: []`, `missingHtmlKeys: []` |
| **TC-04** | FR-07, NFR-06 | JS syntax & bundle size (< 30 KB) | Valid JS, total < 30 KB | `PASS (Automated)` — `vm.Script` OK, `27,864 bytes (27.21 KB)` |
| **TC-05** | FR-07, NFR-05 | Supabase client caching & URL/email sanitization (mocked `fetch`) | Single fetch across lang switches; `javascript:` & bad email stripped | `PASS (Automated)` — `FINAL VERIFICATION PASSED` in Node |
| **TC-06** | AC-01 | Interactive `KK`/`RU`/`EN` switching in real browser on all pages | Text, `html[lang]`, `<title>`, `?lang=` update live | `PENDING (Manual/Live)` |
| **TC-07** | NFR-01 | Responsive layout check at `320 px`, `768 px`, `1280 px` | Zero horizontal overflow (`scrollWidth <= innerWidth`) | `PENDING (Manual/Live)` |
| **TC-08** | AC-06, NFR-03 | Keyboard-only navigation (`Tab`, `Enter`, `Escape` on mobile menu) | Skip link, nav, toggles, and form fully operable | `PENDING (Manual/Live)` |
| **TC-09** | FR-09 | Light / Dark / System theme toggle & persistence | Theme switches and persists across reload | `PENDING (Manual/Live)` |
| **TC-10** | AC-04, AC-05 | Contact form validation & live Supabase `INSERT` (no auth) | Localized errors on invalid input; row created in `contact_messages` | `PENDING (Manual/Live)` |
| **TC-11** | FR-03..FR-05 | Live Supabase `SELECT` of `site_profile` & `site_entries` | Profile & portfolio render in KK/RU/EN without login | `PENDING (Manual/Live)` |
| **TC-12** | FR-10, NFR-05 | Deployed InfinityFree HTTPS check & `404.html` | HTTP redirects to HTTPS; `/nonexistent` renders `404.html` | `PENDING (Manual/Live)` |
| **TC-13** | T6 | Cross-browser check (Chrome + Firefox/Edge/Mobile Safari) | Consistent layout, UTF-8 Kazakh glyphs render properly | `PENDING (Manual/Live)` |
| **TC-14** | T6 | Manual user testing with >= 1 other person | Record tester feedback, defects, and fixes | `PENDING (Manual/Live)` |

---

## T7. AI Workflow & Agentic Review
- See `docs/03_AI_Evidence_Template.md` for the structured 6-exchange log template and the verified agentic code review findings from this workspace.

---

## T8. Deployment Guide & Launch Checklist

### 8.1 Supabase Setup (No Authentication)
1. Open your Supabase project -> **SQL Editor** and execute `supabase/schema.sql`.
2. Insert your truthful KBTU details into `site_profile` and `site_entries` (do not include grades, phone numbers, or home address).
3. Copy **Project URL** and **anon public** key from **Project Settings -> API** into `js/supabase-config.js`.

### 8.2 InfinityFree Deployment
1. Log in to InfinityFree -> **Hosting Accounts -> Manage -> File Manager** -> open `htdocs`.
2. Upload all contents of `tsis-site/` directly into `htdocs/` (do **not** upload `supabase/schema.sql` if you prefer keeping SQL out of webroot, though it contains no secrets; keep `.htaccess`, `index.html`, `404.html`, `css/`, `js/`, `assets/`).
3. Ensure SSL is active on your InfinityFree subdomain so `.htaccess` HTTPS redirect works.

### 8.3 Requires Your Real-World Verification
Before submitting `01_Report.pdf` and `04_Demo.txt`, you must personally complete and record:
- [ ] Fill `js/supabase-config.js` with your real Supabase URL & `anon` key and populate `site_profile` / `site_entries`.
- [ ] Run `TC-06` through `TC-14` in a real browser and on the live `https://` InfinityFree URL, taking screenshots for `01_Report.pdf`.
- [ ] Complete `docs/03_AI_Evidence_Template.md` with your 6 verbatim AI exchanges.
- [ ] Update `docs/04_Demo.txt` with your live `https://` URL and final Git commit hash.
- [ ] Write your **400–600 word reflection** covering: (1) what changed from first prompt to launch, (2) what you verified, (3) remaining limitations (e.g., InfinityFree SSL/propagation, no admin UI for Supabase), and (4) next planned improvement.
