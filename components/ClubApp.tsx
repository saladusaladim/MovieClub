"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { clubStats, watchToast } from "@/lib/mood";
import type { Movie, NewMovieInput, Viewer } from "@/lib/types";
import { AddFilm } from "./AddFilm";
import { Header } from "./Header";
import { Hero } from "./Hero";
import { MoodBoard } from "./MoodBoard";
import { Shelf } from "./Shelf";

type Toast = { id: number; title: string; text: string };

export function ClubApp({
  initialMovies,
  storage,
}: {
  initialMovies: Movie[];
  storage: "atlas" | "local";
}) {
  const [movies, setMovies] = useState<Movie[]>(initialMovies);
  const [viewer, setViewer] = useState<Viewer>("malu");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("movieclub:viewer");
    if (saved === "malu" || saved === "daniel" || saved === "guest") setViewer(saved);
  }, []);

  function changeViewer(next: Viewer) {
    setViewer(next);
    window.localStorage.setItem("movieclub:viewer", next);
  }

  const notify = useCallback((title: string, text: string) => {
    setToast({ id: Date.now(), title, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6200);
    return () => clearTimeout(timer);
  }, [toast]);

  const stats = useMemo(() => clubStats(movies), [movies]);

  async function handleAdd(input: NewMovieInput): Promise<boolean> {
    setAdding(true);
    try {
      const response = await fetch("/api/movies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error("add failed");

      const data = (await response.json()) as { movie: Movie };
      setMovies((current) => [...current, data.movie]);
      notify(
        `${data.movie.title} is on the shelf`,
        input.recommendedByMalu
          ? "Filed under Malu's picks. Bongo has noticed. Freud is pretending he hasn't."
          : "Added to the pile. Nobody has to explain it to the pets.",
      );
      return true;
    } catch {
      notify("That title slipped off the shelf", "The shelf is being difficult. Give it another go in a moment.");
      return false;
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleWatched(movie: Movie) {
    const nextWatched = !movie.watched;
    const optimistic = movies.map((item) =>
      item.id === movie.id
        ? { ...item, watched: nextWatched, watchedAt: nextWatched ? new Date().toISOString() : null }
        : item,
    );
    const percent = clubStats(optimistic).percent;

    setMovies(optimistic);
    setBusyId(movie.id);

    try {
      const response = await fetch(`/api/movies/${movie.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ watched: nextWatched }),
      });
      if (!response.ok) throw new Error("update failed");

      const data = (await response.json()) as { movie: Movie };
      setMovies((current) => current.map((item) => (item.id === movie.id ? data.movie : item)));

      if (nextWatched) {
        const message = watchToast(percent, movie.title);
        notify(message.title, message.text);
      } else {
        notify(
          "Back in the to-watch pile",
          `${movie.title} has been quietly un-watched. Freud watched you do it.`,
        );
      }
    } catch {
      setMovies(movies);
      notify("That didn't stick", "The shelf is being difficult. Try once more.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSetSeasonsWatched(movie: Movie, nextSeasons: number) {
    const total = movie.seasonCount ?? 0;
    if (total <= 0) return;
    const clamped = Math.max(0, Math.min(total, Math.trunc(nextSeasons)));
    const nextWatched = clamped >= total;
    const previous = movie.seasonsWatched ?? 0;

    const optimistic = movies.map((item) =>
      item.id === movie.id
        ? {
            ...item,
            seasonsWatched: clamped,
            watched: nextWatched,
            watchedAt: nextWatched ? (item.watchedAt ?? new Date().toISOString()) : null,
          }
        : item,
    );
    const percent = clubStats(optimistic).percent;

    setMovies(optimistic);
    setBusyId(movie.id);

    try {
      const response = await fetch(`/api/movies/${movie.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seasonsWatched: clamped }),
      });
      if (!response.ok) throw new Error("update failed");

      const data = (await response.json()) as { movie: Movie };
      setMovies((current) => current.map((item) => (item.id === movie.id ? data.movie : item)));

      if (clamped > previous) {
        if (nextWatched) {
          const message = watchToast(percent, movie.title);
          notify(message.title, message.text);
        } else {
          notify(
            `Logged: season ${clamped} of ${movie.title}`,
            `${clamped} of ${total} seasons watched. The pets are ${percent}% happy with Daniel's progress.`,
          );
        }
      } else if (clamped < previous) {
        notify(
          "Season undone",
          clamped === 0
            ? `${movie.title} is back at the start. Freud watched you do it.`
            : `${movie.title} is back to ${clamped} of ${total} seasons watched.`,
        );
      }
    } catch {
      setMovies(movies);
      notify("That didn't stick", "The shelf is being difficult. Try once more.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveNote(movie: Movie, note: string | null): Promise<boolean> {
    setBusyId(movie.id);
    try {
      const response = await fetch(`/api/movies/${movie.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: note ?? "" }),
      });
      if (!response.ok) throw new Error("note update failed");

      const data = (await response.json()) as { movie: Movie };
      setMovies((current) => current.map((item) => (item.id === movie.id ? data.movie : item)));
      notify(
        note ? "Note saved" : "Note removed",
        note ? `“${note}” — pinned to ${movie.title}.` : `The note on ${movie.title} is gone.`,
      );
      return true;
    } catch {
      notify("The note would not save", "The shelf is being difficult. Try once more.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(movie: Movie) {
    setMovies((current) => current.filter((item) => item.id !== movie.id));
    setBusyId(movie.id);

    try {
      const response = await fetch(`/api/movies/${movie.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("delete failed");
      notify(`${movie.title} is off the shelf`, "The pets will not comment on this. Out loud, anyway.");
    } catch {
      setMovies(movies);
      notify("That title is stuck to the shelf", "It would not come off. Try again in a moment.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page">
      <Header viewer={viewer} onViewerChange={changeViewer} />

      <main>
        <Hero />

        <div className="shell">
          <div className="stat-strip">
            <div className="stat">
              <p className="stat-value">{stats.total}</p>
              <p className="stat-label">on the shelf</p>
            </div>
            <div className="stat">
              <p className="stat-value">{stats.picks}</p>
              <p className="stat-label">Malu&rsquo;s picks</p>
            </div>
            <div className="stat">
              <p className="stat-value">{stats.watched}</p>
              <p className="stat-label">watched by Daniel</p>
            </div>
            <div className="stat">
              <p className="stat-value">
                {stats.percent}
                <span>%</span>
              </p>
              <p className="stat-label">pets&rsquo; happiness</p>
            </div>
          </div>
        </div>

        <MoodBoard stats={stats} />

        <AddFilm viewer={viewer} storage={storage} busy={adding} onAdd={handleAdd} />

        <Shelf
          movies={movies}
          busyId={busyId}
          onToggleWatched={handleToggleWatched}
          onSetSeasonsWatched={handleSetSeasonsWatched}
          onSaveNote={handleSaveNote}
          onRemove={handleRemove}
        />
      </main>

      <footer className="footer">
        <div className="shell footer-inner">
          <div>
            <p className="hand">Bongo has opinions. Freud has silence. Minos has the warm spot.</p>
            <p style={{ marginTop: "0.35rem" }}>
              Malu&rsquo;s Movieclub — brewed with tea, butter popcorn and one very old sofa.
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <p className="footer-meta">
              {stats.total} on the shelf · {stats.watched} watched · {stats.percent}% happy pets
            </p>
            <p className="footer-meta" style={{ marginTop: "0.3rem" }}>
              posters via wikipedia
            </p>
          </div>
        </div>
      </footer>

      {toast && (
        <div className="toast" role="status" aria-live="polite" key={toast.id}>
          <strong>{toast.title}</strong>
          <p>{toast.text}</p>
        </div>
      )}
    </div>
  );
}
