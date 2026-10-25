export type Viewer = "malu" | "daniel" | "guest";

export type Movie = {
  id: string;
  title: string;
  year: string | null;
  poster: string | null;
  director: string | null;
  blurb: string | null;
  link: string | null;
  /** True when Malu put the film on the shelf herself. These are the ones that make the pets happy. */
  recommendedByMalu: boolean;
  addedBy: string;
  /** Malu's little note on why it was picked. */
  note: string | null;
  watched: boolean;
  watchedAt: string | null;
  createdAt: string;
};

export type NewMovieInput = Omit<Movie, "id" | "createdAt" | "watched" | "watchedAt">;

export type FilmHit = {
  title: string;
  year: string | null;
  poster: string | null;
  director: string | null;
  blurb: string | null;
  link: string | null;
};
