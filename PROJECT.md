# Marginalia — Current Project State (Post-Stage 1A)

> **Historical specs:** The original Stage 1A prompt is archived at [docs/stage-1a-spec.md](docs/stage-1a-spec.md). Real-device mobile dogfooding notes are in [mobile-notes](mobile-notes).

## Live Deployment & Local Dev
- **Live Offline PWA:** https://dwaweau-17.github.io/marginalia/ (GitHub Pages via `.github/workflows/deploy.yml`; auto-deploys on push to `main`).
- **Stack:** Vite 6 + React 19 + TypeScript + vanilla CSS custom properties (zero UI frameworks, zero backend in Stage 1A).
- **Windows Dev Note:** Invoke `npm.cmd` (PowerShell script execution policy blocks `npm.ps1`). Dev server binds to LAN (`host: true`, port `5173`).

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
  - **Dark PWA Launch Splash:** `manifest.webmanifest` uses `#16181C` plus an inline pre-paint `<style>`/`<script>` in `index.html` so reopening in dark mode in bed never flashes bright white.
- **Typography:** `Newsreader` (headings/titles), `Inter` (`tabular-nums`, body/controls), `Caveat` (margin notes/quotes/signature).

---

## Current Architecture & Implemented Capabilities (Stage 1A Complete)

### 4-Tab Bottom Navigation (`Reading · Books · Clubs · Search`)
1. **Reading** (`src/components/reading/` — default home tab, slot 1):
   - Clothbound hero book card with peeking stack edges, horizontal cover swipe + directional slide animation, and thumb-zone `‹ ••• 1/3 ⇅ ›` switcher & reorder sheet.
   - Bookmark ribbon hidden at `0%` and synced to `%` once started.
   - Fixed-position **Log session** and **Pin note** buttons directly beneath the book hero (consistent vertical muscle memory across all book types).
   - Debossed progress bar with clean `25% / 50% / 75%` marks (supports both **pages** and **audiobook duration** `4h 15m of 16h 10m`).
   - 3-tier **Library Due Slip** (`Pause loan` keeps exact progress and moves book to `Books → Up Next`) + optional calm **Read by** personal target date for non-library books.
   - Unified **Last note / Last quote** card synced from both `Log session` and `Pin note`.
   - 1-tap club bridge pill jumping straight to the active book's club.
2. **Books** (`src/components/books/`):
   - Editable `Caveat` signature summary + 3 segmented views: **`Notes`** (saved quotes/margin notes), **`Up Next`** (paused loans with `Paused · X%` + `Resume`, plus TBR books with `Start`), and **`Finished`**.
   - Footer controls: **Export backup** (JSON download), **Import backup** (JSON restore), and **Reset sample data**.
3. **Clubs** (`src/components/clubs/` — Stage 1A lightweight mock):
   - Local reading circles with edition-safe **`% · Ch.`** anchors that blur notes past the reader's `%` progress and unlock automatically as sessions are logged.
   - Local `New club` mock tray.
4. **Search** (`src/components/search/`):
   - Instant local search across all books and saved notes/quotes.
   - Thumb-reachable **Add a book** button (pre-fills title from query).
   - Tap-active-**Search**-tab-to-focus (Spotify/Apple Music pattern): first tap opens Search cleanly; tapping Search again while active focuses the input and opens the mobile keyboard. Re-tapping any active tab scrolls it smoothly to the top.

### Core Ergonomics & Persistence
- **Unified Note Composer** (`src/components/trays/NoteComposer.tsx`): Identical `Note` / `Quote` + ruled `Caveat` UI shared by both `Log session` and `Pin note`, writing to one unified `pins` store.
- **Fast Logging:** `Log session` uses `To page` (or `Hours / Minutes` for audiobooks) only, starts empty with auto-focus on open, and assumes reading from the last logged position.
- **Add / Edit / Reorder Books:** Auto-assigned preset cover color (no color picker), full `44px` date inputs, book editing, pausing/resuming, deletion, and active reading-order management.
- **Mobile & Offline PWA:** `interactive-widget=resizes-content`, one-tap clear (`×`) on fields, Android edge-back gesture handled via `history.pushState`/`popstate`, `localStorage` persistence (`marginalia_stage1a_v4`), and auto-precached offline service worker (`public/sw.js` + Vite build plugin).

---

## Parked Ideas & Direction for Stage 1B / Phase 2+
- **Real Book Search & Covers:** Replace random cloth colors with real cover art & metadata lookup inside the **Search** tab (removing manual page-count entry).
- **The Stacks (Publicly Lendable Annotated Copies):** Readers (or clubs) can optionally make an annotated copy public; searching a title randomly surfaces unrated annotated copies to "check out" for a limited loan window so borrowers experience another reader's marginalia unlocking as they read.
- **Notes / Marginalia Scaling:** Keep notes as a single source of truth (`pins` linked by `bookId`) while designing how cross-book notes vs. per-book note views scale for heavy annotators without making the app feel empty for non-note-takers.
- **Heavy-Library Stress Testing:** Add a switchable rich sample backup (25+ finished books, 40+ notes) to test long-list browsing, filtering, and scaling before committing to final layouts.
- **Unit Testing:** Add Vitest coverage for pure logic (`src/utils/pacing.ts`, backup/storage hydration, `%` unlock gating) as Stage 1B expands.
