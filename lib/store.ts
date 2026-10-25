import { promises as fs } from "node:fs";
import path from "node:path";
import { MongoClient, type Collection } from "mongodb";
import { seedMovies } from "./seed";
import type { Movie } from "./types";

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
      memory = parsed as Movie[];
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
      return { movies, storage: "atlas" };
    }
  } catch (error) {
    console.error("[movieclub] shared shelf unavailable, falling back to local storage", error);
  }

  return { movies: await readLocal(), storage: "local" };
}

export async function addMovie(
  input: Omit<Movie, "id" | "createdAt" | "watched" | "watchedAt">,
): Promise<Movie> {
  const movie: Movie = {
    ...input,
    id: crypto.randomUUID(),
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
      return (updated as unknown as Movie | null) ?? null;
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
