import type { FilmHit, Kind } from "./types";

/**
 * Films, TV series and their artwork, with no API key to set up.
 * Wikipedia's search finds candidate pages; each summary gives us the artwork,
 * year, director or creator, and a one-line description.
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

function yearFrom(description: string, extract: string, kind: Kind): string | null {
  const fromDescription = description.match(/\b(1[89]\d{2}|20\d{2})\b/);
  if (fromDescription) return fromDescription[1];

  if (kind === "series") {
    // "The series premiered on FX on June 23, 2022"
    const fromExtract = extract.match(
      /(?:premiered|debuted|first aired|first released|released|airs since|aired since)[^.]{0,60}?\b(1[89]\d{2}|20\d{2})\b/i,
    );
    return fromExtract ? fromExtract[1] : null;
  }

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

/** TV series pages say "created by …" in the first sentence instead of "directed by". */
function creatorFrom(text: string): string | null {
  const match = text.match(
    /\b(?:created|developed)\s+(?:and\s+(?:written|developed|produced|directed|executive produced)\s+)?by\s+([^.;,]+?)(?:\s+for\s+|\s+based\s+on\s+|\s+who\s+|\s+and\s+(?:directed|written|produced|stars?|executive|filmed|set|adapted)\b|[.;,]|$)/i,
  );
  if (!match) return null;
  const name = match[1].replace(/\s+/g, " ").trim().replace(/[,;]+$/, "");
  if (!name || name.length > 80) return null;
  return name;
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

/** Wikipedia's ordering is helpful but loose; nudge the titles closest to what was typed to the top. */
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

function cleanTitle(raw: string, kind: Kind): string {
  if (kind === "series") {
    return raw
      .replace(
        /\s*\([^)]*\b(?:miniseries|mini-series|series|sitcom|telenovela|show|programme|program)\b[^)]*\)\s*$/i,
        "",
      )
      .trim();
  }
  return raw.replace(/\s*\((?:film|.*film)\)$/i, "").trim();
}

/** Wikipedia describes film pages as "2001 film by …". People, musicals and soundtracks are not films. */
function isFilmDescription(description: string): boolean {
  if (!/^(1[89]\d{2}|20\d{2})\b/.test(description)) return false;
  if (!/\bfilm\b/i.test(description)) return false;
  if (
    /\b(television|tv|miniseries|series|video game|novel|soundtrack|album|book|filmmaker|director|animator|actor|actress)\b/i.test(
      description,
    )
  ) {
    return false;
  }
  return true;
}

/**
 * Series pages are described loosely: "American television series (2016–2025)",
 * "2019 historical drama television miniseries", "American mockumentary sitcom (2005–2013)".
 */
function isSeriesDescription(description: string): boolean {
  if (!description) return false;
  if (/\bfilm\b/i.test(description)) return false;
  if (/\b(episode|franchise|character|soundtrack|album|novel|video game|podcast|award|filmography)\b/i.test(description)) {
    return false;
  }
  const hasFormat = /\b(miniseries|mini-series|telenovela|sitcom)\b/i.test(description) ||
    /\b(series|show|programme|program)\b/i.test(description);
  const hasMedium = /\b(tv|television|web|streaming|broadcast|animated|anime|radio)\b/i.test(description) ||
    /\b(series|miniseries|mini-series|sitcom|telenovela)\b/i.test(description);
  return hasFormat && hasMedium;
}

function isSeriesHit(rawTitle: string, description: string, extract: string): boolean {
  if (!isSeriesDescription(description)) return false;
  if (/\bseries of\b/i.test(description)) return false;
  if (/^(?:List of|Music of|Filmography)\b|\bseason \d+\b|\(franchise\)|\bepisodes?\b/i.test(rawTitle)) return false;
  if (/^The .+ is the title of several\b|\bmay refer to\b|\bis a list of\b/i.test(extract)) return false;
  // Make sure the page itself is about a series, not an episode, character or list.
  return /\b(series|show|programme|program|sitcom|miniseries)\b/i.test(extract.slice(0, 240));
}

type SeriesFacts = {
  /** Year the show first aired, when the article itself does not say. */
  year: string | null;
  seasonCount: number | null;
  episodeCount: number | null;
};

/** Series articles skip the year and season count often; Wikidata knows them. */
async function seriesFacts(title: string): Promise<SeriesFacts> {
  const facts: SeriesFacts = { year: null, seasonCount: null, episodeCount: null };
  try {
    const params = new URLSearchParams({
      action: "wbgetentities",
      format: "json",
      formatversion: "2",
      sites: "enwiki",
      titles: title,
      props: "claims",
    });
    const response = await fetch(`https://www.wikidata.org/w/api.php?${params.toString()}`, {
      headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT },
      next: { revalidate: 60 * 60 * 24 },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return facts;
    const data = await response.json();
    const entity = Object.values(data?.entities ?? {})[0] as
      | { id?: string; claims?: Record<string, any[]> }
      | undefined;
    // A missing page comes back as the negative id "-1".
    const claims = entity && entity.id !== "-1" ? entity.claims : undefined;
    if (!claims) return facts;

    const live = (prop: string) =>
      (claims[prop] ?? []).filter((claim) => claim?.rank !== "deprecated");

    // P580 = start time, P577 = publication date.
    for (const prop of ["P580", "P577"]) {
      for (const claim of live(prop)) {
        const time: string | undefined = claim?.mainsnak?.datavalue?.value?.time;
        const year = time?.match(/^[+-](\d{4})/)?.[1];
        if (year) {
          facts.year = year;
          break;
        }
      }
      if (facts.year) break;
    }

    // P2437 = number of seasons, P1113 = number of episodes.
    const count = (prop: string): number | null => {
      for (const claim of live(prop)) {
        const amount: unknown = claim?.mainsnak?.datavalue?.value?.amount;
        const value = typeof amount === "string" ? Number(amount.replace(/^\+/, "")) : NaN;
        if (Number.isInteger(value) && value > 0 && value < 10000) return value;
      }
      return null;
    };
    facts.seasonCount = count("P2437");
    facts.episodeCount = count("P1113");
  } catch {
    // No extra facts is fine; the card just shows less.
  }
  return facts;
}

async function summaryToHit(title: string, kind: Kind): Promise<FilmHit | null> {
  const page = title.replace(/ /g, "_");
  const data = await wikiJson(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page)}`,
  );

  const description: string = data?.description ?? "";
  const extract: string = data?.extract ?? "";
  const rawTitle = String(data?.title ?? title);
  const poster = posterUrl(data?.thumbnail?.source);
  const link = data?.content_urls?.desktop?.page ?? null;

  if (kind === "movie") {
    if (!isFilmDescription(description)) return null;
    if (!poster) return null;

    return {
      kind: "movie",
      title: cleanTitle(rawTitle, "movie"),
      year: yearFrom(description, extract, "movie"),
      poster,
      director: directorFrom(description, extract),
      blurb: trimBlurb(extract),
      link,
      seasonCount: null,
      episodeCount: null,
    };
  }

  if (data?.type === "disambiguation") return null;
  if (!isSeriesHit(rawTitle, description, extract)) return null;

  const facts = await seriesFacts(rawTitle);
  // Wikidata has no season count for miniseries; they are one season by definition.
  const seasonCount = facts.seasonCount ?? (/\bminiseries\b/i.test(description) ? 1 : null);

  // Series pages sometimes have no image (or a wide title card). Keep them anyway:
  // the shelf and the search list both cope with a missing poster.
  return {
    kind: "series",
    title: cleanTitle(rawTitle, "series"),
    year: yearFrom(description, extract, "series") ?? facts.year,
    poster,
    director: creatorFrom(extract) ?? creatorFrom(description),
    blurb: trimBlurb(extract),
    link,
    seasonCount,
    episodeCount: facts.episodeCount,
  };
}

type Candidate = { hit: FilmHit; score: number; index: number };

const BAD_TITLES = /^(?:List of|Music of|Filmography|List)\b|\bseason \d+\b|\(franchise\)|\bepisodes?\b|soundtrack/i;

async function searchKind(trimmed: string, kind: Kind): Promise<Candidate[]> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "0",
    gsrlimit: "12",
    gsrsearch: kind === "series" ? `${trimmed} television series` : `${trimmed} film`,
  });

  const results = await wikiJson(`https://en.wikipedia.org/w/api.php?${params.toString()}`);
  const pages: Array<{ title: string; index: number }> = results?.query?.pages ?? [];

  const titles = pages
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((page) => page.title)
    .filter((title) => !BAD_TITLES.test(title))
    .filter((title) =>
      kind === "series"
        ? !/\((?:film|.*film)\)/i.test(title)
        : !/\b(?:tv|television|web) series\b|\(miniseries\)|\(TV series\)/i.test(title),
    )
    .slice(0, 8);

  const settled = await Promise.all(
    titles.map((title) => summaryToHit(title, kind).catch(() => null)),
  );

  return settled
    .map((hit, index) => ({ hit, index }))
    .filter((entry): entry is { hit: FilmHit; index: number } => entry.hit !== null)
    .map((entry) => ({ ...entry, score: relevance(entry.hit.title, trimmed) }))
    .filter((entry) => entry.score > 0);
}

/** Finds both films and TV series for one query, with the closest matches first. */
export async function searchFilms(query: string): Promise<FilmHit[]> {
  const trimmed = query.trim().slice(0, 80);
  if (trimmed.length < 2) return [];

  const settled = await Promise.allSettled([
    searchKind(trimmed, "movie"),
    searchKind(trimmed, "series"),
  ]);
  if (settled.every((result) => result.status === "rejected")) {
    throw (settled[0] as PromiseRejectedResult).reason;
  }

  const films = settled[0].status === "fulfilled" ? settled[0].value : [];
  const series = settled[1].status === "fulfilled" ? settled[1].value : [];

  const ranked = [...films, ...series].sort(
    (a, b) =>
      b.score - a.score ||
      a.index - b.index ||
      (a.hit.kind === "movie" ? -1 : 1) - (b.hit.kind === "movie" ? -1 : 1),
  );

  const seen = new Set<string>();
  const picked: FilmHit[] = [];
  const perKind: Record<Kind, number> = { movie: 0, series: 0 };

  for (const candidate of ranked) {
    if (picked.length >= 8) break;
    if (perKind[candidate.hit.kind] >= 4) continue;
    const key = `${candidate.hit.kind}:${normalize(candidate.hit.title)}:${candidate.hit.year ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    perKind[candidate.hit.kind] += 1;
    picked.push(candidate.hit);
  }

  return picked;
}
