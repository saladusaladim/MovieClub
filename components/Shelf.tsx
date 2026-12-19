"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { Movie } from "@/lib/types";
import { CheckIcon, PawIcon, PlusIcon } from "./icons";

type Filter = "all" | "towatch" | "watched" | "picks";
type KindFilter = "all" | "movie" | "series";

type ShelfProps = {
  movies: Movie[];
  busyId: string | null;
  onToggleWatched: (movie: Movie) => void;
  onSetSeasonsWatched: (movie: Movie, seasonsWatched: number) => void;
  onSaveNote: (movie: Movie, note: string | null) => Promise<boolean>;
  onRemove: (movie: Movie) => void;
};

const TILTS = [-1.1, 0.8, -0.5, 1.2, -0.9, 0.4, 0.9, -0.7];

const FILTER_LABELS: Array<{ id: Filter; label: string }> = [
  { id: "all", label: "Everything" },
  { id: "towatch", label: "To watch" },
  { id: "watched", label: "Watched" },
  { id: "picks", label: "Malu's picks" },
];

const KIND_LABELS: Array<{ id: KindFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "movie", label: "Films" },
  { id: "series", label: "Series" },
];

function MovieCard({
  movie,
  index,
  busy,
  onToggleWatched,
  onSetSeasonsWatched,
  onSaveNote,
  onRemove,
}: {
  movie: Movie;
  index: number;
  busy: boolean;
  onToggleWatched: (movie: Movie) => void;
  onSetSeasonsWatched: (movie: Movie, seasonsWatched: number) => void;
  onSaveNote: (movie: Movie, note: string | null) => Promise<boolean>;
  onRemove: (movie: Movie) => void;
}) {
  const style = { "--tilt": `${TILTS[index % TILTS.length]}deg` } as CSSProperties;
  const [confirming, setConfirming] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const isSeries = movie.kind === "series";
  const seasonCount = isSeries && movie.seasonCount ? movie.seasonCount : 0;
  const seasonsWatched = seasonCount > 0 ? Math.min(movie.seasonsWatched ?? 0, seasonCount) : 0;
  const seasonLabel = seasonCount > 0 ? `${seasonCount} ${seasonCount === 1 ? "season" : "seasons"}` : null;

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 5000);
    return () => clearTimeout(timer);
  }, [confirming]);

  async function saveNote() {
    setSavingNote(true);
    const ok = await onSaveNote(movie, noteDraft.trim() || null);
    setSavingNote(false);
    if (ok) setEditingNote(false);
  }

  return (
    <article className="movie" style={style} data-watched={movie.watched} data-kind={movie.kind}>
      <div className="poster">
        {movie.poster ? (
          movie.link ? (
            <a href={movie.link} target="_blank" rel="noreferrer" title={`${movie.title} on Wikipedia`}>
              <img
                src={movie.poster}
                alt={`Cover art for ${movie.title}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                width={500}
                height={750}
              />
            </a>
          ) : (
            <img
              src={movie.poster}
              alt={`Cover art for ${movie.title}`}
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
          {[movie.year, seasonLabel, movie.director].filter(Boolean).join(" · ") ||
            (isSeries ? "creator unknown" : "director unknown")}
        </p>

        {(isSeries || movie.recommendedByMalu) && (
          <div className="movie-badges">
            {isSeries && <span className="malu-badge kind-badge">TV series</span>}
            {movie.recommendedByMalu && (
              <span className="malu-badge">
                <PawIcon />
                Malu&rsquo;s pick
              </span>
            )}
          </div>
        )}

        {editingNote ? (
          <form
            className="note-edit"
            onSubmit={(event) => {
              event.preventDefault();
              void saveNote();
            }}
          >
            <textarea
              className="note-input note-input-small"
              aria-label={`Note for ${movie.title}`}
              maxLength={280}
              placeholder="Rainy Sunday. Biscuits required."
              value={noteDraft}
              onChange={(event) => setNoteDraft(event.target.value)}
            />
            <div className="note-edit-actions">
              <button type="submit" className="btn btn-solid btn-small" disabled={savingNote}>
                {savingNote ? "Saving…" : "Save note"}
              </button>
              <button
                type="button"
                className="btn btn-quiet btn-small"
                disabled={savingNote}
                onClick={() => setEditingNote(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          movie.note && <p className="movie-note">“{movie.note}”</p>
        )}

        {seasonCount > 0 && (
          <p className="season-status">
            {seasonsWatched >= seasonCount
              ? `All ${seasonCount} ${seasonCount === 1 ? "season" : "seasons"} watched`
              : seasonsWatched === 0
                ? `${seasonCount} ${seasonCount === 1 ? "season" : "seasons"} to watch`
                : `Watching · ${seasonsWatched} of ${seasonCount} seasons done`}
          </p>
        )}

        <div className="movie-actions">
          {seasonCount > 0 ? (
            <>
              {seasonsWatched < seasonCount && (
                <button
                  type="button"
                  className="watch-btn"
                  disabled={busy}
                  title={`Daniel watched season ${seasonsWatched + 1}`}
                  onClick={() => onSetSeasonsWatched(movie, seasonsWatched + 1)}
                >
                  <PlusIcon /> Watch season {seasonsWatched + 1}
                </button>
              )}
              {seasonsWatched > 0 && (
                <button
                  type="button"
                  className="remove-btn note-btn"
                  disabled={busy}
                  title="Undo the latest watched season"
                  onClick={() => onSetSeasonsWatched(movie, seasonsWatched - 1)}
                >
                  undo season
                </button>
              )}
            </>
          ) : (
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
          )}
          {!editingNote && (
            <button
              type="button"
              className="remove-btn note-btn"
              disabled={busy}
              title={movie.note ? "Edit the note" : "Add a note"}
              onClick={() => {
                setNoteDraft(movie.note ?? "");
                setEditingNote(true);
              }}
            >
              {movie.note ? "edit note" : "add note"}
            </button>
          )}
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
            title={confirming ? "Click again to remove it" : "Take this off the shelf"}
          >
            {confirming ? "sure?" : "remove"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function Shelf({ movies, busyId, onToggleWatched, onSetSeasonsWatched, onSaveNote, onRemove }: ShelfProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");

  const counts = useMemo(
    () => ({
      all: movies.length,
      films: movies.filter((movie) => movie.kind !== "series").length,
      series: movies.filter((movie) => movie.kind === "series").length,
      towatch: movies.filter((movie) => !movie.watched).length,
      watched: movies.filter((movie) => movie.watched).length,
      picks: movies.filter((movie) => movie.recommendedByMalu).length,
    }),
    [movies],
  );

  const heading = [
    counts.films > 0 || counts.series === 0
      ? `${counts.films} ${counts.films === 1 ? "film" : "films"}`
      : null,
    counts.series > 0 ? `${counts.series} series` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const visible = useMemo(() => {
    const sorted = [...movies].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const ofKind =
      kindFilter === "all"
        ? sorted
        : sorted.filter((movie) => (movie.kind === "series") === (kindFilter === "series"));
    if (filter === "towatch") return ofKind.filter((movie) => !movie.watched);
    if (filter === "watched") return ofKind.filter((movie) => movie.watched);
    if (filter === "picks") return ofKind.filter((movie) => movie.recommendedByMalu);
    return ofKind;
  }, [movies, filter, kindFilter]);

  const kindCounts: Record<KindFilter, number> = {
    all: counts.all,
    movie: counts.films,
    series: counts.series,
  };

  return (
    <section className="section shell" id="shelf">
      <div className="section-head">
        <div>
          <p className="kicker">the shelf</p>
          <h2 className="section-title">
            {heading}{" "}
            <span style={{ color: "var(--ink-faint)", fontSize: "0.55em", letterSpacing: 0 }}>
              · {counts.watched} watched
            </span>
          </h2>
        </div>

        <div className="shelf-controls">
          <div className="chips" role="group" aria-label="Filter by type">
            {KIND_LABELS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="chip"
                data-active={kindFilter === option.id}
                aria-pressed={kindFilter === option.id}
                onClick={() => setKindFilter(option.id)}
              >
                {option.label}
                <span style={{ opacity: 0.55, marginLeft: "0.35rem" }}>{kindCounts[option.id]}</span>
              </button>
            ))}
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
      </div>

      <div className="grid">
        {visible.map((movie, index) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            index={index}
            busy={busyId === movie.id}
            onToggleWatched={onToggleWatched}
            onSetSeasonsWatched={onSetSeasonsWatched}
            onSaveNote={onSaveNote}
            onRemove={onRemove}
          />
        ))}

        {visible.length === 0 && (
          <div className="empty-shelf">
            <h3>{movies.length === 0 ? "The shelf is bare." : "Nothing in this pile."}</h3>
            <p>
              {movies.length === 0
                ? "Bongo has brought a DVD in his mouth. It is a coaster. Add a real film or series above."
                : "Try another filter, or add something new to the shelf."}
            </p>
            <div className="cta-row" style={{ justifyContent: "center" }}>
              <a className="btn btn-ghost" href="#add">
                Add a film or series
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
