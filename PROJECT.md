# Marginalia — Current Project State (Stage 1B Complete)

> **Historical specs:** The original Stage 1A prompt is archived at [docs/stage-1a-spec.md](docs/stage-1a-spec.md). Real-device mobile dogfooding notes are in [mobile-notes](mobile-notes).

## Live Deployment & Local Dev
- **Live Offline PWA:** https://dwaweau-17.github.io/marginalia/ (GitHub Pages via `.github/workflows/deploy.yml`; auto-deploys on push to `main`).
- **Stack:** Vite 6 + React 19 + TypeScript + vanilla CSS custom properties + Vitest (zero UI frameworks, zero backend in Stage 1A/1B).
- **Windows Dev Note:** Invoke `npm.cmd` (PowerShell script execution policy blocks `npm.ps1`). Dev server binds to LAN (`host: true`, port `5173`). Run `npm.cmd test` for Vitest unit tests and `npm.cmd run build` for `tsc -b && vite build`.

---

## Working Agreement: Assistant Scope Gatekeeper (IMPORTANT for Every Chat)
- The user naturally shares ideas, friction, and sparks continuously while using the app. **Never expect them to hold feedback back — instead, ALWAYS act as an active scope gatekeeper:**
  1. **Capture everything:** Log every future idea into the Parking Lot / roadmap so nothing is ever lost.
  2. **Triage & actively push back:** Sort every batch of feedback honestly into **Build Now** (real bugs or daily friction in the current stage) vs. **Park for Later** (animations, visual polish, or Stage 2/3 features). Explicitly recommend waiting on parked items so we don't spin endlessly in one stage.
  3. **Respect stage freezes:** Once a stage's core loop is solid, nudge toward dogfooding or advancing to the next stage instead of endless tweaking.

---

## Locked Product, Tone & Accessibility Guardrails
- **Tone & Copy:** Casual, plain, and invisible—text should melt into the background without sounding formal, corny, or self-advertising.
  - Use **Light mode / Dark mode** (not themed room names).
  - Never advertise core mechanics in UI chrome (no `"Spoiler-Gated"`, no `"Recalculates gently"`, no `"Reading at your own pace"`).
  - Zero gamification, streak guilt, or star ratings.
- **Color & Colorblindness Accessibility:**
  - The user has red-weak color vision (deep reds/crimsons collapse toward muted brown/gray; blues remain crisp and high-contrast).
  - **Primary Accent:** Muted archival slate-blue (`#34597B` light / `#6D9DC5` dark) on bright cool-white surfaces (`#F3F5F7` canvas, `#FFFFFF` cards, `#161B22` ink) in light mode, and `#16181C` / `#202329` in dark mode.
  - **Never rely on hue alone for status:** The 3-tier library due slip pairs color with visual weight—`> 5 days` (thin top line + outlined stamp), `3–5 days` (medium amber top bar + tinted stamp), `<= 2 days` (full frame + thick top bar + solid filled stamp with clock SVG).
  - **No meaningless decorative color bars** on list cards.
  - **Dark PWA Launch Splash:** `manifest.webmanifest` uses `#16181C` plus an inline pre-paint `<style>`/`<script>` in `index.html` (reading `marginalia_stage1b_v5` / `v4` / `v3`) so reopening in dark mode in bed never flashes bright white.
- **Typography:** `Newsreader` (headings/titles), `Inter` (`tabular-nums`, body/controls), `Caveat` (margin notes/quotes/signature).

---

## Current Architecture & Implemented Capabilities (Stage 1B Complete)

### 4-Tab Bottom Navigation (`Reading · Books · Clubs · Search`)
1. **Reading** (`src/components/reading/` — default home tab, slot 1):
   - Tactile hero book card supporting **3-way covers** (catalog edition cover art, private device-only compressed photo upload, or clothbound color), optional provenance stamp (only rendered when set), graceful offline fallback, horizontal cover swipe + directional slide animation, static cover-stage height (switcher & buttons never jump between cloth and art covers), clean `‹ ••• ›` switcher (last logged book floats to front), and height-anchored peeking stack edges.
   - Bookmark ribbon hidden at `0%` and synced to `%` once started.
   - Fixed-position **Log session** (with inline `% -> Pages` switch and inline total-page expansion when typing past `totalPages`) and **Pin note** buttons directly beneath the book hero.
   - Debossed progress bar with clean `25% / 50% / 75%` marks supporting **pages**, **audiobook duration** (`4h 15m of 16h 10m`), and **percentage (`%`)** tracking.
   - 3-tier **Library Due Slip** (`Pause loan` keeps exact progress and moves book to `Books → Up Next`) + optional calm **Read by** personal target date for non-library books.
   - Tappable **Last note / Last quote** card (and tappable book hero) opening that book's **Book Folio** in 1 tap.
   - 1-tap **Borrowed copy** bridge pill (when a copy from The Stacks is checked out) and **Club** bridge pill.
   - Calm **Finished** completion tray when logging reaches 100% (optional closing thought + quick link to revisit your notes).
2. **Books** (`src/components/books/`):
   - Editable `Caveat` signature summary (`Reading · Finished · Notes` counts).
   - Dedicated **`Notes & quotes`** entry card cleanly separated from book shelves, opening the full cross-book **All Notes** tray (search, `All / Notes / Quotes`, `Recent / By book`, book filter, author summary, and delete).
   - Scrollable **Shelf Strip** strictly for shelves: **`Up Next`** (paused loans + TBR), **`Finished`**, **`DNF`** (Did Not Finish), plus user-created **custom shelves (`+ Shelf`)**.
   - Tapping any book opens its **Book Folio** (`BookFolioTray.tsx`): hero-row pencil edit icon (safely away from `×`), spacious `44px` action buttons, scrollable **Shelf Picker** (`ShelfPickerTray.tsx`, built for 20+ shelves with search & inline `+ Create a new shelf`), all notes/quotes for that book with search/filter/inline edit/delete, session log, editable closing thought, and linked borrowed Stack copy (with `↻` shuffle when multiple copies exist).
   - `EditBookTray.tsx` includes a full-row clickable Cover disclosure (auto-loading Open Library editions), optional Copy type, dedicated **Mark finished**, **Pause**, **Did not finish**, and red destructive **Remove**.
   - Footer tools: **Export backup** / **Import backup** (v3/v4/v5 compatible JSON), **Load heavy sample** (26 books, 43 notes, audiobooks, `%` tracking, DNF, custom shelves), and **Reset sample data**.
3. **Clubs & The Stacks** (`src/components/clubs/` — local Stage 1B prototype):
   - **`Clubs`**: Local reading circles with edition-safe **`% · Ch.`** anchors that blur notes past the reader's `%` progress and unlock automatically as sessions are logged, plus local `New` club tray.
   - **`The Stacks`**: Local interactive prototype of unrated, lendable annotated copies (`src/data/stacksCatalog.ts`) with 14-day loan windows, `↻` copy shuffle, last-numbered-page edition verification (`VerifyLengthTray.tsx`), quiet margin marks (`Felt this`, `Made me think`, `Saw it differently` + `Add my note`), 1-screen **Return copy** mood & anonymous reader-affinity card (`ReturnStackCopyTray.tsx`), and `%`-gated unlocking synced live to `Reading`.
4. **Search** (`src/components/search/`):
   - Instant local search across your books, notes/quotes, and matching annotated copies in The Stacks (automatically clears when leaving the Search tab).
   - Live debounced **Open Library catalog search** (`src/utils/catalog.ts`) with **`All · Title · Author`** filter chips, **"Show more results"** pagination, cover thumbnails, median page counts, canonical `workKey`/`isbn`, and clean offline fallback.
   - Split catalog row actions: tapping the row opens a **Catalog Book Info** sheet (`CatalogBookInfoTray.tsx`, with work description, edition cover + page count picker, matching Stacks copy + shuffle, and consistent 1-tap **`Start reading`** + scrollable **`Add to shelf ▾`**); tapping the circular `+` button quick-adds straight to `Up Next` while staying in Search with a clickable `View ›` toast.
   - Streamlined manual **Add a book** tray with optional page count (defaults smoothly to `%` if left blank), collapsible optional copy details (`Library Loan` / `Read by`), and full-row cover disclosure.
   - Tap-active-**Search**-tab-to-focus; re-tapping any active tab scrolls smoothly to the top.

### Core Ergonomics, Persistence & Testing
- **Instant Light/Dark Mode Snap & Editorial Header:** Borderless canvas-blended `TopHeader` with quiet contextual counts, plus 1-frame transition suppression on theme toggle so every surface snaps simultaneously.
- **Progress Anchor Invariant (`src/utils/pacing.ts`):** Changing a book's total length or switching between `Pages`, `Audiobook`, and `Percent %` automatically reconciles every saved note's `page` and `percent` via `reconcilePinsForBookEdit` so anchors never drift out of sync.
- **Mobile & Offline PWA:** `interactive-widget=resizes-content`, one-tap clear (`×`), Android edge-back gesture via `history.pushState`/`popstate`, `localStorage` persistence (`marginalia_stage1b_v5` with automatic migration from `v4` & `v3`), and auto-precached service worker (`public/sw.js` caching app assets, Google Fonts, and fetched Open Library covers).
- **Unit Tests (Vitest):** 17 tests covering `pacing.ts` (all 3 formats, due tiers, pin reconciliation, `%` unlocking), `storage.ts` (v3/v4→v5 migration, backup validation), `catalog.ts` (Open Library search, edition & work detail normalization), and `stacksCatalog.ts`.

---

## Next Horizon (Stage 2+ — Backend, Shared Reading & Safety)
- **Local-First Sync Seam & Optional Sign-In:** Move storage behind a repository + offline outbox queue (Supabase Postgres + Auth + RLS recommended), keeping zero-login local mode working offline.
- **Live Private Micro-Clubs (2–10 Readers) & Live Stacks:** True server-side `%` spoiler gating (future notes never sent over the wire), private invite codes, Quiet Mutual Keep-in-Touch (opt-in 72h double-blind post-read connect with no DMs during reading), and live opt-in Stacks publishing/checkout.
- **Trust, Safety & Age Guardrails:** Plain-text-only public notes (no HTML/links), fair-use quote caps, private-by-default pre-publish review + instant unpublish, 1-tap report/flag-spoiler with auto-quarantine, personal uploaded covers kept strictly device-local, 13+ minimum age floor for accounts, no external contact sharing for under-18s, age-tiered public spaces, and mature content filtering.
