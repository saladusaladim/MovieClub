export type Viewer = "malu" | "daniel" | "guest";

/** What sits on the shelf: a film or a TV series. */
export type Kind = "movie" | "series";

export type Movie = {
  id: string;
  title: string;
  year: string | null;
  poster: string | null;
  /** Director for films, creator for series. */
  director: string | null;
  blurb: string | null;
  link: string | null;
  /** Older saved entries have no kind and count as films. */
  kind: Kind;
  /** For series: how many seasons the show has, when known. Null for films. */
  seasonCount: number | null;
  /** For series: how many episodes the show has, when known. Null for films. */
  episodeCount: number | null;
  /** For series: how many seasons Daniel has watched so far. Stays 0 for films. */
  seasonsWatched: number;
  /** True when Malu put the film or series on the shelf herself. These are the ones that make the pets happy. */
  recommendedByMalu: boolean;
  addedBy: string;
  /** Malu's little note on why it was picked. */
  note: string | null;
  watched: boolean;
  watchedAt: string | null;
  createdAt: string;
};

export type NewMovieInput = Omit<Movie, "id" | "createdAt" | "watched" | "watchedAt" | "seasonsWatched">;

export type FilmHit = {
  kind: Kind;
  title: string;
  year: string | null;
  poster: string | null;
  director: string | null;
  blurb: string | null;
  link: string | null;
  seasonCount: number | null;
  episodeCount: number | null;
};
