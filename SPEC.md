# Marginalia — Phase 1 (Stage 1A) Build Spec

## 0. Antigravity Agent Instructions (Read First)
1. **Plan Before Coding:** Read this entire spec and generate an **Implementation Plan Artifact** before writing any code. Wait for my approval on the plan before executing.
2. **Strict Stage 1A Scope:** Build a local-first, mobile-first interactive web prototype only. Do **not** scaffold auth, user accounts, Firebase/Supabase/PostgreSQL, or any Phase 2+ features.
3. **Build One Module at a Time:** Follow this sequence rather than generating everything in one pass:
   - Step 1: 3-Room horizontal shell, bottom bar, and Day/Night design tokens.
   - Step 2: **The Desk** (active book card, vertical bookmark ribbon, dynamic pacing, 3-tier due slip).
   - Step 3: Dual logging trays (`Log a Session` & `Pin a Page`) + `localStorage` persistence + seed data.
   - Step 4: Lightweight mocks for **The Stacks** (spoiler-gating demo) and **The Archive** (Ex Libris + ledger).
4. **Verify Visually Before Finishing:** Launch the local dev server in the built-in preview browser and check every item in **Section 6 (Verification Checklist)** at mobile viewport width (`390x844`) before marking a step complete.

---

## 1. Product Thesis & Aesthetic Guardrails
- **Metaphor:** A well-loved, heavily annotated library book passed down across thoughtful readers—not a bureaucratic tracker (Goodreads/StoryGraph) and not a noisy social feed (Fable/Discord). Marginalia is a reading companion, **not** an e-reader.
- **Visual Feel:** Warm parchment, crisp editorial typography, debossed card containers, fabric bookmark ribbons, and physical ink stamps. Quiet utility; zero clutter, zero neon/SaaS gradients, zero gamified streak guilt.
- **Default Landing:** Open directly onto **The Desk** (center room). No splash screen, no login wall, no hamburger menu.

---

## 2. Locked Design Tokens (Do Not Substitute Defaults)

### Color Palette (Day Reading Room / Night Library)
| Token | Light (Day) | Dark (Night) | Usage |
| :--- | :--- | :--- | :--- |
| Surface Base | `#FBF8F1` (Warm Parchment) | `#18181A` (Antique Charcoal) | Primary background |
| Card Elevate | `#FFFFFF` (Pure Vellum) | `#222226` (Worn Leather) | Book cards, trays, modals |
| Primary Ink | `#262421` (Lampblack Ink) | `#E6E2D8` (Parchment White) | Headings, titles, primary text |
| Secondary Ink | `#6B665E` (Faded Ink) | `#9C978D` (Muted Lead) | Metadata, page counts, timestamps |
| Accent Tone | `#A84A32` (Terracotta Wax) | `#C86D53` (Warm Amber Red) | Bookmark ribbon, active nav, urgent due alert (<= 2 days) |
| Warning Ochre | `#C88A32` (Warm Ochre) | `#D49B4B` (Muted Ochre) | Library due slip warning (3–5 days remaining) |
| Stamp Blue | `#2C4D6F` (Library Ink Blue) | `#4E78A6` (Muted Slate Blue) | Library date stamps (> 5 days), provenance seals |

### Typography
- **Headings & Display:** `Newsreader` (editorial serif)
- **Body, Counters & Inputs:** `Inter` (clean sans)
- **Margin Notes & Signatures:** `Caveat` (handwriting script)

---

## 3. Spatial Architecture (Three Horizontal Rooms)
Navigate via smooth horizontal swipe/pager with page-weight inertia plus an ultra-slim bottom bar (icons: book spines for **The Stacks**, open folio with ribbon for **The Desk**, wax seal for **The Archive**) and a gliding ink active indicator. Global left-edge swipe dismisses sheets/trays.

1. **The Desk (Center — PRIMARY FOCUS OF STAGE 1A):**
   - **Active Books Hero Carousel:** Authentic book proportions, subtle spine curvature, gentle shadow, vertical Terracotta Wax bookmark ribbon synced to current page %, and a corner Provenance Stamp (`Public Library Loan`, `Personal Hardcover`, `Paperback`, `E-Reader`).
   - **Progress & Milestone Track:** Dual readout (`Page 184 of 420` + `44% Complete`) over a slender debossed bar with chapter milestone notches.
   - **Daily Pacing & 3-Tier Library Due Slip:**
     - Formula: `Daily Target = ceil((Total Pages - Current Page) / Remaining Days)`.
     - Recalculates smoothly on every log; never shows "streak broken" or punitive red badges.
     - 3-tier due slip ink: `> 5 days` = Stamp Blue (`#2C4D6F`), `3–5 days` = Warning Ochre (`#C88A32`), `<= 2 days` = Terracotta Wax (`#A84A32`).
   - **Central Logging Hub (Dual-Pathway Bottom Trays):**
     - **Log a Session (Range Log):** Fast page-range input + optional 1-line impression (completable in <= 5 seconds).
     - **Pin a Page (Page Pin):** Exact page number + verbatim quote or margin note rendered in `Caveat` (completable in <= 12 seconds).
   - **Keyboard & Tray Ergonomics:** Enforce `interactive-widget=resizes-content` so trays stay above mobile keyboards. Every tray has a top-right `×` and swipe-to-dismiss; every numeric and text field has a one-tap clear (`×`) button.

2. **The Stacks (Left — Lightweight Mock for Stage 1A):**
   - Simple TBR queue + mocked 6–10 member micro-club preview demonstrating spoiler gating (margin notes beyond the user's logged page are visually blurred/locked until progress crosses that threshold).

3. **The Archive (Right — Lightweight for Stage 1A):**
   - **Ex Libris** personal bookplate card + chronological ledger of completed books and personal pinned notes.

---

## 4. Persistence & Initial Seed Data
- **Storage:** Local-first (`localStorage` or `IndexedDB`). All added books, logged sessions, and pinned notes persist across page refreshes.
- **Seed State:** Pre-populate 2–3 realistic sample books (at least one `Public Library Loan` with an upcoming due date) and sample margin notes (including locked future-page notes) so the app is immediately testable on first load.

---

## 5. Explicitly Out of Scope (Do NOT Build in Stage 1A)
- No authentication, user accounts, Firebase/Supabase/PostgreSQL backend, or real-time networking.
- No margin heatmap density bars on the progress track (deferred to Phase 3).
- No Ambient Palimpsest overlays, camera OCR, voice memos/audio lounges, ILS/Libby API sync, star ratings, or streak counters.

---

## 6. Verification Checklist (Must Pass Before Finishing)
1. **Tokens & Theme:** Light (`#FBF8F1`) and Dark (`#18181A`) modes toggle cleanly with `Newsreader`, `Inter`, and `Caveat` loaded—no unstyled default sans or generic blue buttons.
2. **Dynamic Pacing:** Logging a session advances the vertical bookmark ribbon, updates `Page X of Y` and `%`, and recalculates the daily page target immediately.
3. **3-Tier Due Slip:** Changing a library book's due date shifts the slip ink accurately across `> 5 days`, `3–5 days`, and `<= 2 days`.
4. **Spoiler Gating Demo:** Logging progress past a locked milestone unlocks its margin notes in The Stacks.
5. **Tray Ergonomics:** Both `Log a Session` and `Pin a Page` trays have working top-right `×` buttons and one-tap field clear (`×`) buttons, and remain usable at mobile viewport width (`390x844`).
6. **Persistence:** Reloading the browser retains newly added books, updated page counts, and pinned notes.