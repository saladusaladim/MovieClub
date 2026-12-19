import { promises as fs } from "node:fs";
import path from "node:path";
import { MongoClient, type Collection } from "mongodb";
import { seedMovies } from "./seed";
import type { Movie, NewMovieInput } from "./types";

export type StorageMode = "atlas" | "local";

export type Shelf = {
  movies: Movie[];
  storage: StorageMode;
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "movies.json");

type StoreGlobal = typeof globalThis & {
  __movieclubMongo?: Promise<MongoClient>;
};

const globalStore = globalThis as StoreGlobal;

let memory: Movie[] | null = null;
let localQueue: Promise<unknown> = Promise.resolve();

/**
 * Entries saved before series support have no kind (they are films) and no season
 * fields. Fill those in so the rest of the app can rely on them.
 */
function normalizeMovie(movie: Movie): Movie {
  const kind = movie.kind === "series" ? "series" : "movie";
  const seasonCount = typeof movie.seasonCount === "number" && movie.seasonCount > 0 ? movie.seasonCount : null;
  const episodeCount = typeof movie.episodeCount === "number" && movie.episodeCount > 0 ? movie.episodeCount : null;
  const seasonsWatched = typeof movie.seasonsWatched === "number" ? movie.seasonsWatched : 0;
  return { ...movie, kind, seasonCount, episodeCount, seasonsWatched };
}

/** The local fallback is a single JSON file, so read-modify-write it one task at a time. */
function withLocalLock<T>(task: () => Promise<T>): Promise<T> {
  const run = localQueue.then(task, task);
  localQueue = run.catch(() => undefined);
  return run;
}

/**
 * One collection per site, one document per film. The whole shelf is small enough
 * that a MongoDB Atlas free tier is more than enough, and per-film documents mean
 * two people adding a film at the same time cannot overwrite each other.
 */
async function moviesCollection(): Promise<Collection<Movie> | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  if (!globalStore.__movieclubMongo) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    globalStore.__movieclubMongo = client.connect();
  }

  const client = await globalStore.__movieclubMongo;
  return client.db(process.env.MONGODB_DB || "malus_movieclub").collection<Movie>("movies");
}

async function ensureSeeded(coll: Collection<Movie>) {
  const meta = coll.db.collection<{ _id: string; at: string }>("meta");
  const marker = await meta.findOne({ _id: "shelf-seeded-v1" });
  if (marker) return;

  const existing = await coll.countDocuments({}, { limit: 1 });
  if (existing === 0) {
    try {
      await coll.insertMany(seedMovies());
    } catch (error) {
      console.error("[movieclub] could not write the starter shelf", error);
    }
  }
  await meta.updateOne(
    { _id: "shelf-seeded-v1" },
    { $setOnInsert: { at: new Date().toISOString() } },
    { upsert: true },
  );
}

async function readLocal(): Promise<Movie[]> {
  // Always prefer what is on disk: the page and the API routes can run in separate
  // module instances, and a memory cache would quietly go stale between them.
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memory = (parsed as Movie[]).map(normalizeMovie);
      return memory;
    }
  } catch {
    // No readable file yet, or a read-only filesystem (Vercel without MONGODB_URI).
  }

  if (memory) return memory;
  memory = seedMovies();
  await writeLocal();
  return memory;
}

async function writeLocal(): Promise<void> {
  if (!memory) return;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(memory, null, 2), "utf8");
    await fs.rename(tmp, DATA_FILE);
  } catch (error) {
    // Vercel's filesystem is read-only outside /tmp, which is expected without MONGODB_URI.
    console.error("[movieclub] local shelf is not writable, keeping it in memory", error);
  }
}

export async function loadShelf(): Promise<Shelf> {
  try {
    const coll = await moviesCollection();
    if (coll) {
      await ensureSeeded(coll);
      const movies = await coll
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: 1 })
        .toArray();
      return { movies: movies.map(normalizeMovie), storage: "atlas" };
    }
  } catch (error) {
    console.error("[movieclub] shared shelf unavailable, falling back to local storage", error);
  }

  return { movies: await readLocal(), storage: "local" };
}

export async function addMovie(input: NewMovieInput): Promise<Movie> {
  const movie: Movie = {
    ...input,
    id: crypto.randomUUID(),
    seasonsWatched: 0,
    watched: false,
    watchedAt: null,
    createdAt: new Date().toISOString(),
  };

  try {
    const coll = await moviesCollection();
    if (coll) {
      await coll.insertOne({ ...movie });
      return movie;
    }
  } catch (error) {
    console.error("[movieclub] could not save the film to the shared shelf", error);
  }

  return withLocalLock(async () => {
    const local = await readLocal();
    memory = [...local, movie];
    await writeLocal();
    return movie;
  });
}

export async function findMovie(id: string): Promise<Movie | null> {
  try {
    const coll = await moviesCollection();
    if (coll) {
      const doc = await coll.findOne({ id }, { projection: { _id: 0 } });
      return doc ? normalizeMovie(doc as unknown as Movie) : null;
    }
  } catch (error) {
    console.error("[movieclub] could not look up the title on the shared shelf", error);
  }

  return withLocalLock(async () => {
    const local = await readLocal();
    const found = local.find((movie) => movie.id === id);
    return found ? normalizeMovie(found) : null;
  });
}

export async function updateMovie(id: string, patch: Partial<Movie>): Promise<Movie | null> {
  const clean = { ...patch };
  delete clean.id;
  delete clean.createdAt;

  try {
    const coll = await moviesCollection();
    if (coll) {
      const updated = await coll.findOneAndUpdate(
        { id },
        { $set: clean },
        { returnDocument: "after", projection: { _id: 0 } },
      );
      return updated ? normalizeMovie(updated as unknown as Movie) : null;
    }
  } catch (error) {
    console.error("[movieclub] could not update the film on the shared shelf", error);
  }

  return withLocalLock(async () => {
    const local = await readLocal();
    const index = local.findIndex((movie) => movie.id === id);
    if (index === -1) return null;
    const next = { ...local[index], ...clean } as Movie;
    memory = local.map((movie, i) => (i === index ? next : movie));
    await writeLocal();
    return next;
  });
}

/**
 * Marks a title watched or not. A series with a known season count is only watched
 * when every season is watched, so toggling it fills or clears all seasons.
 */
export async function setWatched(id: string, watched: boolean): Promise<Movie | null> {
  const movie = await findMovie(id);
  if (!movie) return null;

  const patch: Partial<Movie> = {
    watched,
    watchedAt: watched ? new Date().toISOString() : null,
  };
  if (movie.kind === "series" && movie.seasonCount) {
    patch.seasonsWatched = watched ? movie.seasonCount : 0;
  }
  return updateMovie(id, patch);
}

/** Moves a series to a new season count; the whole show counts as watched at the end. */
export async function setSeasonsWatched(id: string, seasonsWatched: number): Promise<Movie | null> {
  const movie = await findMovie(id);
  if (!movie || movie.kind !== "series" || !movie.seasonCount) return null;

  const total = movie.seasonCount;
  const next = Math.max(0, Math.min(total, Math.trunc(seasonsWatched)));
  const watched = next >= total;
  const watchedAt = watched
    ? movie.watched && movie.watchedAt
      ? movie.watchedAt
      : new Date().toISOString()
    : null;

  return updateMovie(id, { seasonsWatched: next, watched, watchedAt });
}

export async function deleteMovie(id: string): Promise<boolean> {
  try {
    const coll = await moviesCollection();
    if (coll) {
      const result = await coll.deleteOne({ id });
      return result.deletedCount > 0;
    }
  } catch (error) {
    console.error("[movieclub] could not remove the film from the shared shelf", error);
  }

  return withLocalLock(async () => {
    const local = await readLocal();
    const next = local.filter((movie) => movie.id !== id);
    if (next.length === local.length) return false;
    memory = next;
    await writeLocal();
    return true;
  });
}
