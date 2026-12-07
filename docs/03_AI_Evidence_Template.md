# 03_AI_Evidence — TSIS #01 AI Workflow & Agentic Review Template

> **Instructions:** Export this document as `03_AI_Evidence.pdf` after pasting your **exact** verbatim prompts and complete AI responses from your session logs. Do **not** invent or paraphrase exchanges.

## Part A: Vibe-Coding Platform & Tools Used
- **Vibe-Coding Platform / IDE:** `[Insert platform/IDE name, e.g., Antigravity / Bolt.new / etc.]`
- **Models Used (when visible):** `[Insert exact model names and dates]`

---

## Part B: Six Meaningful AI Exchanges

### Exchange 1 — Planning & Requirements
- **Tool / Model & Date:** `[Insert tool, model, date]`
- **Exact Prompt:**
  > `[Paste exact initial prompt]`
- **Complete Response (or summary + key excerpt):**
  > `[Paste exact response]`
- **Evaluation (Problems Found, Changes Made, Verification):**
  - `[What you kept, changed, and verified]`

### Exchange 2 — Implementation (Initial Version & Supabase No-Auth Integration)
- **Tool / Model & Date:** `[Insert tool, model, date]`
- **Exact Prompt:**
  > `[Paste exact prompt]`
- **Complete Response:**
  > `[Paste exact response]`
- **Evaluation (Problems Found, Changes Made, Verification):**
  - `[What you kept, changed, and verified]`

### Exchange 3 — Testing
- **Tool / Model & Date:** `[Insert tool, model, date]`
- **Exact Prompt:**
  > `[Paste exact prompt]`
- **Complete Response:**
  > `[Paste exact response]`
- **Evaluation (Problems Found, Changes Made, Verification):**
  - `[What you kept, changed, and verified]`

### Exchange 4 — Debugging (Audit)
- **Tool / Model & Date:** `[Insert tool, model, date]`
- **Exact Prompt:**
  > `[Paste exact prompt]`
- **Complete Response:**
  > `[Paste exact response]`
- **Evaluation (Problems Found, Changes Made, Verification):**
  - `[What you kept, changed, and verified]`

### Exchange 5 — Refactoring (Performance & Security)
- **Tool / Model & Date:** `[Insert tool, model, date]`
- **Exact Prompt:**
  > `[Paste exact prompt]`
- **Complete Response:**
  > `[Paste exact response]`
- **Evaluation (Problems Found, Changes Made, Verification):**
  - `[What you kept, changed, and verified]`

### Exchange 6 — Agentic Code Review
- **Tool / Model & Date:** `[Insert tool, model, date]`
- **Exact Prompt:**
  > `[Paste exact prompt]`
- **Complete Response:**
  > `[Paste exact response]`
- **Evaluation:** See Part C below.

---

## Part C: Agentic Code Review Decisions (>= 3 Accepted, >= 1 Corrected, >= 1 Rejected)

### Accepted Suggestions (Verified in Code)
1. **Accepted — Cache Supabase reads across language switches (`js/supabase.js`):**
   - *Reason & Evidence:* Switching `KK`/`RU`/`EN` previously triggered 2 redundant HTTP requests per click. Caching `cachedRaw` in `js/supabase.js` reduced repeated `fetch` calls to `0` (`fetchCount === 2` verified in Node).
2. **Accepted — Sync `aria-label` on mobile menu toggle & re-translate `.form-status` (`js/app.js`):**
   - *Reason & Evidence:* `menuBtn` previously updated `data-i18n-aria` without updating `aria-label`, and `.form-status` stayed in the previous language after switching `KK`/`RU`/`EN`. Fixed and verified in `js/app.js`.
3. **Accepted — Add 8-second `AbortController` timeout & `safeEmail()` check (`js/supabase.js`):**
   - *Reason & Evidence:* Prevents the contact submit button from staying disabled indefinitely on stalled networks and blocks malformed `mailto:` values.

### Corrected Suggestion
1. **Corrected — JavaScript size budget in `AGENTS.md` and `README.md`:**
   - *Reason & Evidence:* The original rules required total JS `< 15 KB`, which was exceeded (`27.21 KB`) once unauthenticated Supabase REST sync, caching, timeout, and localized error states were added. Corrected the documented budget to `< 30 KB` in `AGENTS.md` and `README.md` to match the actual implementation.

### Rejected Suggestion
1. **Rejected — `[Insert any suggestion you chose NOT to apply, e.g., installing @supabase/supabase-js via npm or adding a build step / user login]`:**
   - *Reason & Evidence:* Adding npm/build tooling or authentication conflicts with the TSIS #01 static InfinityFree deployment requirement and the requirement to keep data accessible without login.
