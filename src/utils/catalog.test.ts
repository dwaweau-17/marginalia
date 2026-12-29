import { describe, expect, it } from 'vitest';
import {
  normalizeOpenLibrarySearch,
  normalizeWorkDetails,
  normalizeWorkEditions,
  openLibraryCoverUrl,
} from './catalog';

describe('Open Library catalog normalization', () => {
  it('normalizes search documents and deduplicates by work key', () => {
    const raw = {
      docs: [
        {
          key: '/works/OL20881964W',
          title: 'Piranesi',
          author_name: ['Susanna Clarke'],
          first_publish_year: 2020,
          number_of_pages_median: 245,
          cover_i: 10389354,
          isbn: ['163557563X', '9781635575637'],
        },
        {
          // Duplicate key should be skipped
          key: '/works/OL20881964W',
          title: 'Piranesi (Duplicate)',
          author_name: ['Susanna Clarke'],
        },
        {
          // Missing author should fall back cleanly, ignore invalid tiny page counts
          key: '/works/OL999W',
          title: 'Collected Margin Notes',
          number_of_pages_median: 3,
        },
      ],
    };

    const items = normalizeOpenLibrarySearch(raw);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      key: '/works/OL20881964W',
      title: 'Piranesi',
      author: 'Susanna Clarke',
      firstPublishYear: 2020,
      pageCount: 245,
      isbn: '9781635575637',
      coverId: 10389354,
      coverUrl: openLibraryCoverUrl(10389354, 'L'),
      thumbUrl: openLibraryCoverUrl(10389354, 'M'),
    });
    expect(items[1].author).toBe('Unknown author');
    expect(items[1].pageCount).toBeUndefined();
    expect(items[1].coverUrl).toBeUndefined();
  });

  it('extracts deduplicated edition cover options and ignores negative cover IDs', () => {
    const raw = {
      entries: [
        {
          key: '/books/OL1M',
          covers: [-1, 555001],
          number_of_pages: 272,
          publish_date: '2020',
          publishers: ['Bloomsbury'],
        },
        {
          key: '/books/OL2M',
          covers: [555001], // duplicate cover ID skipped
          number_of_pages: 272,
        },
        {
          key: '/books/OL3M',
          covers: [555002],
          number_of_pages: 245,
          publish_date: 'Sep 2021',
          publishers: ['Vintage'],
        },
      ],
    };

    const editions = normalizeWorkEditions(raw);
    expect(editions).toHaveLength(2);
    expect(editions[0].coverId).toBe(555001);
    expect(editions[0].pages).toBe(272);
    expect(editions[0].publisher).toBe('Bloomsbury');
    expect(editions[1].coverId).toBe(555002);
    expect(editions[1].thumbUrl).toBe(openLibraryCoverUrl(555002, 'M'));
  });

  it('normalizes Open Library work descriptions and subjects cleanly', () => {
    const details = normalizeWorkDetails({
      description: {
        value: 'A quiet house of infinite halls. ([source][1])\n----------\n[1]: https://example.com',
      },
      subjects: ['form:novel', 'series:Mistborn', 'Fantasy', 'Labyrinths', 'Memory', 'Very long subject name that should be filtered out cleanly because it is way too long', 'Journals'],
    });
    expect(details.description).toBe('A quiet house of infinite halls.');
    expect(details.subjects).toEqual(['Fantasy', 'Labyrinths', 'Memory', 'Journals']);

    // Long synopses are preserved without silent 420-char truncation
    const longDesc = 'A '.repeat(300).trim();
    expect(normalizeWorkDetails({ description: longDesc }).description).toBe(longDesc);
  });

  it('handles null or malformed API responses without throwing', () => {
    expect(normalizeOpenLibrarySearch(null)).toEqual([]);
    expect(normalizeWorkEditions({})).toEqual([]);
    expect(normalizeWorkDetails(null)).toEqual({ description: undefined, subjects: [] });
  });
});
