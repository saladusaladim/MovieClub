"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { Movie } from "@/lib/types";
import { CheckIcon, PawIcon, PlusIcon } from "./icons";

type Filter = "all" | "towatch" | "watched" | "picks";

type ShelfProps = {
  movies: Movie[];
  busyId: string | null;
  onToggleWatched: (movie: Movie) => void;
  onRemove: (movie: Movie) => void;
};

const TILTS = [-1.1, 0.8, -0.5, 1.2, -0.9, 0.4, 0.9, -0.7];

const FILTER_LABELS: Array<{ id: Filter; label: string }> = [
  { id: "all", label: "Everything" },
  { id: "towatch", label: "To watch" },
  { id: "watched", label: "Watched" },
  { id: "picks", label: "Malu's picks" },
];

function MovieCard({
  movie,
  index,
  busy,
  onToggleWatched,
  onRemove,
}: {
  movie: Movie;
  index: number;
  busy: boolean;
  onToggleWatched: (movie: Movie) => void;
  onRemove: (movie: Movie) => void;
}) {
  const style = { "--tilt": `${TILTS[index % TILTS.length]}deg` } as CSSProperties;
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 5000);
    return () => clearTimeout(timer);
  }, [confirming]);

  return (
    <article className="movie" style={style} data-watched={movie.watched}>
      <div className="poster">
        {movie.poster ? (
          movie.link ? (
            <a href={movie.link} target="_blank" rel="noreferrer" title={`${movie.title} on Wikipedia`}>
              <img
                src={movie.poster}
                alt={`Poster for ${movie.title}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                width={500}
                height={750}
              />
            </a>
          ) : (
            <img
              src={movie.poster}
              alt={`Poster for ${movie.title}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              width={500}
              height={750}
            />
          )
        ) : (
          <div
            style={{
              aspectRatio: "2 / 3",
              display: "grid",
              placeItems: "center",
              background: "#e9d8b8",
              fontSize: "0.8rem",
              color: "var(--ink-faint)",
            }}
          >
            no poster found
          </div>
        )}
        {movie.watched && <span className="stamp">watched</span>}
      </div>

      <div className="movie-body">
        <h3 className="movie-title">{movie.title}</h3>
        <p className="movie-meta">
          {[movie.year, movie.director].filter(Boolean).join(" · ") || "director unknown"}
        </p>

        {movie.recommendedByMalu && (
          <span className="malu-badge">
            <PawIcon />
            Malu&rsquo;s pick
          </span>
        )}

        {movie.note && <p className="movie-note">“{movie.note}”</p>}

        <div className="movie-actions">
          <button
            type="button"
            className="watch-btn"
            data-watched={movie.watched}
            aria-pressed={movie.watched}
            disabled={busy}
            title={movie.watched ? "Undo — put it back in the to-watch pile" : "Daniel watched this one"}
            onClick={() => onToggleWatched(movie)}
          >
            {movie.watched ? (
              <>
                <CheckIcon /> Daniel watched it
              </>
            ) : (
              <>
                <PlusIcon /> Mark as watched
              </>
            )}
          </button>
          <button
            type="button"
            className="remove-btn"
            data-confirming={confirming}
            disabled={busy}
            onClick={() => {
              if (confirming) {
                setConfirming(false);
                onRemove(movie);
              } else {
                setConfirming(true);
              }
            }}
            aria-label={
              confirming
                ? `Confirm removing ${movie.title} from the shelf`
                : `Remove ${movie.title} from the shelf`
            }
            title={confirming ? "Click again to remove it" : "Take this film off the shelf"}
          >
            {confirming ? "sure?" : "remove"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function Shelf({ movies, busyId, onToggleWatched, onRemove }: ShelfProps) {
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(
    () => ({
      all: movies.length,
      towatch: movies.filter((movie) => !movie.watched).length,
      watched: movies.filter((movie) => movie.watched).length,
      picks: movies.filter((movie) => movie.recommendedByMalu).length,
    }),
    [movies],
  );

  const visible = useMemo(() => {
    const sorted = [...movies].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === "towatch") return sorted.filter((movie) => !movie.watched);
    if (filter === "watched") return sorted.filter((movie) => movie.watched);
    if (filter === "picks") return sorted.filter((movie) => movie.recommendedByMalu);
    return sorted;
  }, [movies, filter]);

  return (
    <section className="section shell" id="shelf">
      <div className="section-head">
        <div>
          <p className="kicker">the shelf</p>
          <h2 className="section-title">
            {counts.all} {counts.all === 1 ? "film" : "films"}{" "}
            <span style={{ color: "var(--ink-faint)", fontSize: "0.55em", letterSpacing: 0 }}>
              · {counts.watched} watched
            </span>
          </h2>
        </div>

        <div className="chips" role="group" aria-label="Filter the shelf">
          {FILTER_LABELS.map((option) => (
            <button
              key={option.id}
              type="button"
              className="chip"
              data-active={filter === option.id}
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
            >
              {option.label}
              <span style={{ opacity: 0.55, marginLeft: "0.35rem" }}>{counts[option.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid">
        {visible.map((movie, index) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            index={index}
            busy={busyId === movie.id}
            onToggleWatched={onToggleWatched}
            onRemove={onRemove}
          />
        ))}

        {visible.length === 0 && (
          <div className="empty-shelf">
            <h3>{movies.length === 0 ? "The shelf is bare." : "Nothing in this pile."}</h3>
            <p>
              {movies.length === 0
                ? "Bongo has brought a DVD in his mouth. It is a coaster. Add a real film above."
                : "Try another filter, or add something new to the shelf."}
            </p>
            <div className="cta-row" style={{ justifyContent: "center" }}>
              <a className="btn btn-ghost" href="#add">
                Add a film
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
