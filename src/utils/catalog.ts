export type CatalogSearchMode = 'all' | 'title' | 'author';

export interface CatalogBook {
  key: string;
  title: string;
  author: string;
  firstPublishYear?: number;
  pageCount?: number;
  isbn?: string;
  coverId?: number;
  coverUrl?: string;
  thumbUrl?: string;
}

export interface CatalogSearchResponse {
  items: CatalogBook[];
  numFound: number;
  hasMore: boolean;
}

export interface EditionCoverOption {
  id: string;
  coverId: number;
  coverUrl: string;
  thumbUrl: string;
  pages?: number;
  year?: string;
  publisher?: string;
}

export interface WorkDetails {
  description?: string;
  subjects: string[];
}

export interface BookMetadata extends WorkDetails {
  workKey?: string;
  firstPublishYear?: number;
  isbn?: string;
  pageCount?: number;
  coverUrl?: string;
}

const workDetailsCache = new Map<string, WorkDetails>();
const bookMetadataCache = new Map<string, BookMetadata>();

export function openLibraryCoverUrl(coverId: number, size: 'S' | 'M' | 'L' = 'L'): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

interface RawSearchDoc {
  key?: unknown;
  title?: unknown;
  author_name?: unknown;
  first_publish_year?: unknown;
  number_of_pages_median?: unknown;
  cover_i?: unknown;
  isbn?: unknown;
}

export function normalizeOpenLibrarySearch(raw: unknown): CatalogBook[] {
  if (!raw || typeof raw !== 'object') return [];
  const docs = (raw as { docs?: unknown }).docs;
  if (!Array.isArray(docs)) return [];

  const results: CatalogBook[] = [];
  const seenKeys = new Set<string>();

  for (const item of docs as RawSearchDoc[]) {
    const key = typeof item.key === 'string' ? item.key.trim() : '';
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!key || !title || seenKeys.has(key)) continue;
    seenKeys.add(key);

    const authors = Array.isArray(item.author_name)
      ? item.author_name.filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
      : [];
    const author = authors.length > 0 ? authors.slice(0, 2).join(', ') : 'Unknown author';

    const firstPublishYear =
      typeof item.first_publish_year === 'number' && Number.isFinite(item.first_publish_year)
        ? item.first_publish_year
        : undefined;

    const pageCount =
      typeof item.number_of_pages_median === 'number' &&
      Number.isFinite(item.number_of_pages_median) &&
      item.number_of_pages_median >= 10
        ? Math.round(item.number_of_pages_median)
        : undefined;

    const coverId =
      typeof item.cover_i === 'number' && Number.isFinite(item.cover_i) && item.cover_i > 0
        ? item.cover_i
        : undefined;

    const isbnList = Array.isArray(item.isbn)
      ? item.isbn.filter((v): v is string => typeof v === 'string' && v.trim().length >= 10)
      : [];
    const isbn = isbnList.find((v) => v.length === 13) ?? isbnList[0];

    results.push({
      key,
      title,
      author,
      firstPublishYear,
      pageCount,
      isbn,
      coverId,
      coverUrl: coverId ? openLibraryCoverUrl(coverId, 'L') : undefined,
      thumbUrl: coverId ? openLibraryCoverUrl(coverId, 'M') : undefined,
    });
  }

  return results;
}

interface RawEditionEntry {
  key?: unknown;
  covers?: unknown;
  number_of_pages?: unknown;
  publish_date?: unknown;
  publishers?: unknown;
}

export function normalizeWorkEditions(raw: unknown): EditionCoverOption[] {
  if (!raw || typeof raw !== 'object') return [];
  const entries = (raw as { entries?: unknown }).entries;
  if (!Array.isArray(entries)) return [];

  const options: EditionCoverOption[] = [];
  const seenCoverIds = new Set<number>();

  for (const entry of entries as RawEditionEntry[]) {
    if (!Array.isArray(entry.covers)) continue;
    const validCoverId = entry.covers.find(
      (id): id is number => typeof id === 'number' && Number.isFinite(id) && id > 0
    );
    if (!validCoverId || seenCoverIds.has(validCoverId)) continue;
    seenCoverIds.add(validCoverId);

    const pages =
      typeof entry.number_of_pages === 'number' &&
      Number.isFinite(entry.number_of_pages) &&
      entry.number_of_pages >= 10
        ? Math.round(entry.number_of_pages)
        : undefined;

    const year =
      typeof entry.publish_date === 'string' && entry.publish_date.trim()
        ? entry.publish_date.trim()
        : undefined;

    const publisher =
      Array.isArray(entry.publishers) &&
      typeof entry.publishers[0] === 'string' &&
      entry.publishers[0].trim()
        ? entry.publishers[0].trim()
        : undefined;

    options.push({
      id: typeof entry.key === 'string' ? entry.key : `cover-${validCoverId}`,
      coverId: validCoverId,
      coverUrl: openLibraryCoverUrl(validCoverId, 'L'),
      thumbUrl: openLibraryCoverUrl(validCoverId, 'M'),
      pages,
      year,
      publisher,
    });

    if (options.length >= 12) break;
  }

  return options;
}

export function normalizeWorkDetails(raw: unknown): WorkDetails {
  if (!raw || typeof raw !== 'object') return { subjects: [] };
  const obj = raw as { description?: unknown; subjects?: unknown };
  let description: string | undefined;
  if (typeof obj.description === 'string') {
    description = obj.description.trim();
  } else if (
    obj.description &&
    typeof obj.description === 'object' &&
    typeof (obj.description as { value?: unknown }).value === 'string'
  ) {
    description = ((obj.description as { value: string }).value).trim();
  }

  // Strip noisy Open Library markdown reference footers if present
  if (description) {
    description = description
      .replace(/\r\n/g, '\n')
      .replace(/\s*\(\[source\][^)]*\)/gi, '')
      .replace(/----------[\s\S]*$/m, '')
      .trim();
    if (description.length > 420) {
      description = `${description.slice(0, 417).trimEnd()}…`;
    }
  }

  const subjects = Array.isArray(obj.subjects)
    ? obj.subjects
        .filter(
          (s): s is string =>
            typeof s === 'string' &&
            s.trim().length > 0 &&
            s.length < 32 &&
            !s.includes(':') &&
            !s.includes('--') &&
            !/^nyt:/i.test(s)
        )
        .slice(0, 4)
    : [];

  return { description: description || undefined, subjects };
}

export async function searchOpenLibrary(
  query: string,
  options?: {
    mode?: CatalogSearchMode;
    page?: number;
    limit?: number;
    signal?: AbortSignal;
  }
): Promise<CatalogSearchResponse> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return { items: [], numFound: 0, hasMore: false };

  const mode = options?.mode ?? 'all';
  const page = Math.max(1, options?.page ?? 1);
  const limit = options?.limit ?? 12;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    fields: 'key,title,author_name,first_publish_year,number_of_pages_median,cover_i,isbn',
  });

  if (mode === 'title') {
    params.set('title', trimmed);
  } else if (mode === 'author') {
    params.set('author', trimmed);
    params.set('sort', 'editions');
  } else {
    params.set('q', trimmed);
  }

  const res = await fetch(`https://openlibrary.org/search.json?${params.toString()}`, {
    signal: options?.signal,
  });
  if (!res.ok) {
    throw new Error(`Catalog search failed (${res.status})`);
  }
  const data = (await res.json()) as { numFound?: unknown; docs?: unknown };
  const items = normalizeOpenLibrarySearch(data);
  const numFound =
    typeof data.numFound === 'number' && Number.isFinite(data.numFound)
      ? data.numFound
      : items.length;
  const hasMore = page * limit < numFound && items.length > 0;

  return { items, numFound, hasMore };
}

export async function fetchEditionCovers(
  options: { workKey?: string; title?: string; author?: string },
  signal?: AbortSignal
): Promise<EditionCoverOption[]> {
  let workKey = options.workKey?.trim();

  if (!workKey && options.title?.trim()) {
    const q = options.author?.trim()
      ? `${options.title.trim()} ${options.author.trim()}`
      : options.title.trim();
    const { items } = await searchOpenLibrary(q, { limit: 4, signal });
    workKey = items[0]?.key;
  }

  if (!workKey || !workKey.startsWith('/works/')) return [];

  const res = await fetch(`https://openlibrary.org${workKey}/editions.json?limit=30`, {
    signal,
  });
  if (!res.ok) {
    throw new Error(`Edition lookup failed (${res.status})`);
  }
  const data: unknown = await res.json();
  return normalizeWorkEditions(data);
}

export async function fetchWorkDetails(
  workKey: string,
  signal?: AbortSignal
): Promise<WorkDetails> {
  if (!workKey.startsWith('/works/')) return { subjects: [] };
  const cached = workDetailsCache.get(workKey);
  if (cached) return cached;
  const res = await fetch(`https://openlibrary.org${workKey}.json`, { signal });
  if (!res.ok) return { subjects: [] };
  const data: unknown = await res.json();
  const normalized = normalizeWorkDetails(data);
  workDetailsCache.set(workKey, normalized);
  return normalized;
}

/** Fetches cached Open Library metadata for any library book (by workKey or title/author fallback) */
export async function fetchBookMetadata(
  options: { workKey?: string; title: string; author: string },
  signal?: AbortSignal
): Promise<BookMetadata> {
  const cacheKey =
    options.workKey?.trim() ||
    `${options.title.trim().toLowerCase()}::${options.author.trim().toLowerCase()}`;
  const cached = bookMetadataCache.get(cacheKey);
  if (cached) return cached;

  let resolvedWorkKey = options.workKey?.trim();
  let firstPublishYear: number | undefined;
  let isbn: string | undefined;
  let pageCount: number | undefined;
  let coverUrl: string | undefined;

  if (!resolvedWorkKey && options.title.trim()) {
    const q = options.author.trim()
      ? `${options.title.trim()} ${options.author.trim()}`
      : options.title.trim();
    const { items } = await searchOpenLibrary(q, { limit: 3, signal });
    const match = items[0];
    if (match) {
      resolvedWorkKey = match.key;
      firstPublishYear = match.firstPublishYear;
      isbn = match.isbn;
      pageCount = match.pageCount;
      coverUrl = match.coverUrl;
    }
  }

  const details =
    resolvedWorkKey && resolvedWorkKey.startsWith('/works/')
      ? await fetchWorkDetails(resolvedWorkKey, signal)
      : { subjects: [] };

  const result: BookMetadata = {
    workKey: resolvedWorkKey,
    description: details.description,
    subjects: details.subjects,
    firstPublishYear,
    isbn,
    pageCount,
    coverUrl,
  };
  bookMetadataCache.set(cacheKey, result);
  return result;
}
