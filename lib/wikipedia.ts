import type { FilmHit } from "./types";

/**
 * Films and their posters, with no API key to set up.
 * Wikipedia's search finds candidate pages; each summary gives us the poster,
 * year, director and a one-line description.
 */
const USER_AGENT = "MalusMovieclub/1.0 (a very small film club)";
const TIMEOUT_MS = 9000;

async function wikiJson(url: string): Promise<any> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT },
    next: { revalidate: 60 * 60 * 24 },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Wikipedia responded ${response.status}`);
  return response.json();
}

/** Ask Wikimedia for a slightly larger rendition of the poster, at a sane file size. */
function posterUrl(source: string | undefined): string | null {
  if (!source) return null;
  const clean = source.split("?")[0];
  const bigger = clean.replace(/\/thumb\/(.+?)\/(\d+)px-/, (_match, rest: string) => `/thumb/${rest}/500px-`);
  return bigger.replace(/^http:\/\//, "https://");
}

function yearFrom(description: string, extract: string): string | null {
  const fromDescription = description.match(/\b(1[89]\d{2}|20\d{2})\b/);
  if (fromDescription) return fromDescription[1];
  const fromExtract = extract.match(/\((1[89]\d{2}|20\d{2})\s+film\)/);
  return fromExtract ? fromExtract[1] : null;
}

function directorFrom(description: string, extract: string): string | null {
  const fromDescription = description.match(/\bby\s+(.+)$/);
  if (fromDescription) {
    const name = fromDescription[1]
      .split(/\s+(?:following|about|based|starring|documenting|chronicling|with|from)\s+/i)[0]
      .replace(/[.;,]+$/, "")
      .trim();
    if (name && name.length <= 60) return name;
  }

  // "directed by Akira Kurosawa" — stop after a few capitalised words rather than
  // swallowing the rest of the sentence.
  const fromExtract = extract.match(
    /directed by\s+([A-Z][\w.'’\-]+(?:\s+[A-Z][\w.'’\-]+){0,2})/,
  );
  return fromExtract ? fromExtract[1].trim() : null;
}

function trimBlurb(extract: string | undefined): string | null {
  if (!extract) return null;
  const cleaned = extract.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 240) return cleaned;
  const cut = cleaned.slice(0, 240);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 120 ? lastSpace : 240)}…`;
}

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "and",
  "in",
  "for",
  "to",
  "le",
  "la",
  "les",
  "el",
]);

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Wikipedia's ordering is helpful but loose; nudge the films closest to what was typed to the top. */
function relevance(title: string, query: string): number {
  const t = normalize(title);
  const q = normalize(query);
  if (!t || !q) return 0;
  if (t === q) return 12;
  if (t.startsWith(q)) return 8;
  if (t.includes(q)) return 6;

  const words = q.split(" ").filter((word) => word.length > 1 && !STOP_WORDS.has(word));
  if (words.length === 0) return 0;

  const titleWords = t.split(" ");
  const hits = words.filter((word) => titleWords.some((tw) => tw === word || tw.startsWith(word))).length;
  return hits;
}

async function summaryToFilm(title: string): Promise<FilmHit | null> {
  const page = title.replace(/ /g, "_");
  const data = await wikiJson(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page)}`,
  );

  const description: string = data?.description ?? "";
  const extract: string = data?.extract ?? "";

  // Wikipedia describes film pages as "2001 film by …". People, musicals and soundtracks
  // are described differently, so a leading year plus the word film keeps the list clean.
  if (!/^(1[89]\d{2}|20\d{2})\b/.test(description)) return null;
  if (!/\bfilm\b/i.test(description)) return null;
  if (
    /\b(television|tv|miniseries|series|video game|novel|soundtrack|album|book|filmmaker|director|animator|actor|actress)\b/i.test(
      description,
    )
  ) {
    return null;
  }

  const poster = posterUrl(data?.thumbnail?.source);
  if (!poster) return null;

  return {
    title: String(data.title ?? title).replace(/\s*\((?:film|.*film)\)$/i, "").trim(),
    year: yearFrom(description, extract),
    poster,
    director: directorFrom(description, extract),
    blurb: trimBlurb(extract),
    link: data?.content_urls?.desktop?.page ?? null,
  };
}

export async function searchFilms(query: string): Promise<FilmHit[]> {
  const trimmed = query.trim().slice(0, 80);
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "0",
    gsrlimit: "12",
    gsrsearch: `${trimmed} film`,
  });

  const results = await wikiJson(`https://en.wikipedia.org/w/api.php?${params.toString()}`);
  const pages: Array<{ title: string; index: number }> = results?.query?.pages ?? [];

  const titles = pages
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((page) => page.title)
    .filter((title) => !/\((?:tv|television|web) series\)/i.test(title))
    .slice(0, 6);

  const settled = await Promise.all(
    titles.map((title) => summaryToFilm(title).catch(() => null)),
  );

  return settled
    .map((film, index) => ({ film, index }))
    .filter((entry): entry is { film: FilmHit; index: number } => entry.film !== null)
    .map((entry) => ({ ...entry, score: relevance(entry.film.title, trimmed) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 6)
    .map((entry) => entry.film);
}
