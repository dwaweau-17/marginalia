import { describe, expect, it } from 'vitest';
import type { Book, MarginPin } from '../types/marginalia';
import {
  classifyDueTier,
  computePacing,
  computePercent,
  dateInputToIso,
  formatDuration,
  formatDistanceToPercent,
  formatPinAnchor,
  formatPosition,
  formatReadingDate,
  formatTotalLength,
  isNoteUnlocked,
  isoToDateInput,
  normalizeBookKey,
  positionForPercent,
  reconcilePinsForBookEdit,
} from './pacing';

describe('pacing & progress anchor invariants', () => {
  const fixedToday = new Date(2026, 11, 21); // Dec 21, 2026 (local)

  it('computes percent cleanly across pages, audio, and percentage formats', () => {
    expect(computePercent(184, 487)).toBe(38);
    expect(computePercent(0, 300)).toBe(0);
    expect(computePercent(400, 300)).toBe(100);
    expect(computePercent(-10, 300)).toBe(0);
    expect(computePercent(62, 100)).toBe(62);
  });

  it('calculates daily target and 3-tier library due states accurately', () => {
    const baseBook: Pick<
      Book,
      'currentPage' | 'totalPages' | 'dueDate' | 'targetDate' | 'format' | 'provenance'
    > = {
      format: 'pages',
      totalPages: 400,
      currentPage: 200,
      provenance: 'Library Loan',
      dueDate: '2026-12-25', // 4 days remaining
    };

    const fourDays = computePacing(baseBook, undefined, fixedToday);
    expect(fourDays.percent).toBe(50);
    expect(fourDays.remainingUnits).toBe(200);
    expect(fourDays.remainingDays).toBe(4);
    expect(fourDays.dailyTarget).toBe(50);
    expect(fourDays.dueTier).toBe('ochre');
    expect(fourDays.isLibraryDue).toBe(true);

    const urgent = computePacing(
      { ...baseBook, dueDate: '2026-12-23' }, // 2 days left
      undefined,
      fixedToday
    );
    expect(urgent.dueTier).toBe('urgent');
    expect(urgent.dailyTarget).toBe(100);

    const calm = computePacing(
      { ...baseBook, dueDate: '2026-12-30' }, // 9 days left
      undefined,
      fixedToday
    );
    expect(calm.dueTier).toBe('blue');
    expect(calm.dailyTarget).toBe(23);
  });

  it('keeps personal read-by dates calm (blue) even when close', () => {
    const personal = computePacing(
      {
        format: 'pages',
        totalPages: 300,
        currentPage: 250,
        provenance: 'Hardcover',
        targetDate: '2026-12-22', // tomorrow
      },
      undefined,
      fixedToday
    );
    expect(personal.isLibraryDue).toBe(false);
    expect(personal.dueTier).toBe('blue');
    expect(personal.dailyTarget).toBe(50);
  });

  it('supports percentage-only format cleanly without requiring page count', () => {
    const pctBook = {
      format: 'percent' as const,
      totalPages: 100,
      currentPage: 42,
      provenance: 'E-Reader' as const,
      targetDate: '2026-12-26', // 5 days
    };

    const pacing = computePacing(pctBook, undefined, fixedToday);
    expect(pacing.isPercent).toBe(true);
    expect(pacing.percent).toBe(42);
    expect(pacing.remainingUnits).toBe(58);
    expect(pacing.dailyTarget).toBe(12); // ceil(58 / 5)
    expect(formatPosition(pctBook, 42)).toBe('42%');
    expect(formatTotalLength(pctBook)).toBe('% tracked');
    expect(formatPinAnchor(pctBook, { page: 42, percent: 42 })).toBe('42%');
  });

  it('recomputes pin percentages whenever totalPages is edited in same format', () => {
    const pins: MarginPin[] = [
      {
        id: 'p1',
        bookId: 'b1',
        page: 200,
        percent: 50,
        kind: 'note',
        text: 'Midpoint turn',
        pinnedAt: '2026-12-20T00:00:00Z',
      },
      {
        id: 'p2',
        bookId: 'b1',
        page: 390,
        percent: 98,
        kind: 'quote',
        text: 'Near end',
        pinnedAt: '2026-12-20T00:00:00Z',
      },
      {
        id: 'p3',
        bookId: 'other',
        page: 100,
        percent: 50,
        kind: 'note',
        text: 'Untouched book',
        pinnedAt: '2026-12-20T00:00:00Z',
      },
    ];

    // User fixes edition page count from 400 -> 350
    const updated = reconcilePinsForBookEdit(pins, 'b1', 'pages', 'pages', 350);
    expect(updated[0].page).toBe(200);
    expect(updated[0].percent).toBe(57); // 200 / 350 = 57.1%
    expect(updated[1].page).toBe(350); // clamped to new max
    expect(updated[1].percent).toBe(100);
    expect(updated[2]).toEqual(pins[2]); // untouched
  });

  it('preserves percent anchor and remaps position when switching formats', () => {
    const pins: MarginPin[] = [
      {
        id: 'p1',
        bookId: 'b1',
        page: 150,
        percent: 50,
        kind: 'note',
        text: 'Halfway note',
        pinnedAt: '2026-12-20T00:00:00Z',
      },
    ];

    // Switch pages -> audio (10 hours = 600 mins)
    const toAudio = reconcilePinsForBookEdit(pins, 'b1', 'pages', 'audio', 600);
    expect(toAudio[0].percent).toBe(50);
    expect(toAudio[0].page).toBe(300);

    // Switch audio -> percent
    const toPercent = reconcilePinsForBookEdit(toAudio, 'b1', 'audio', 'percent', 100);
    expect(toPercent[0].percent).toBe(50);
    expect(toPercent[0].page).toBe(50);
  });

  it('enforces edition-safe percentage spoiler gating', () => {
    expect(isNoteUnlocked(36, 38)).toBe(true);
    expect(isNoteUnlocked(38, 38)).toBe(true);
    expect(isNoteUnlocked(40, 38)).toBe(false);
    expect(isNoteUnlocked(0, 0)).toBe(true);
    expect(isNoteUnlocked(1, 0)).toBe(false);
  });

  it('classifies due tiers and formats durations and book keys cleanly', () => {
    expect(classifyDueTier(6)).toBe('blue');
    expect(classifyDueTier(5)).toBe('ochre');
    expect(classifyDueTier(3)).toBe('ochre');
    expect(classifyDueTier(2)).toBe('urgent');
    expect(classifyDueTier(-1)).toBe('urgent');
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(120)).toBe('2h');
    expect(formatDuration(255)).toBe('4h 15m');
    expect(normalizeBookKey('The Shadow of the Wind', 'Carlos Ruiz Zafón')).toBe(
      'shadow of the wind::carlos ruiz zaf n'
    );
  });

  it('round-trips local calendar date inputs without timezone day drift', () => {
    const iso = dateInputToIso('2026-12-15');
    expect(iso).toBeDefined();
    expect(isoToDateInput(iso)).toBe('2026-12-15');
    expect(formatReadingDate(iso!)).toMatch(/Dec 15/);
  });

  it('computes exact unlock page and distance to next locked note', () => {
    // For a 644-page book (Malice), 39% unlocks at exact page 248 (248/644 = 38.51% -> 39%)
    const unlockPage = positionForPercent(644, 39);
    expect(computePercent(unlockPage, 644)).toBeGreaterThanOrEqual(39);
    expect(computePercent(unlockPage - 1, 644)).toBeLessThan(39);

    expect(
      formatDistanceToPercent(
        { format: 'pages', totalPages: 644, currentPage: unlockPage - 18 },
        39
      )
    ).toBe('18 pages');
    expect(
      formatDistanceToPercent(
        { format: 'pages', totalPages: 644, currentPage: unlockPage - 1 },
        39
      )
    ).toBe('1 page');
    expect(
      formatDistanceToPercent(
        { format: 'percent', totalPages: 100, currentPage: 32 },
        39
      )
    ).toBe('7%');
  });
});
