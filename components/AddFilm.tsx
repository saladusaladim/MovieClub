"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { FilmHit, Kind, NewMovieInput, Viewer } from "@/lib/types";
import { CheckIcon, SearchIcon } from "./icons";

type AddFilmProps = {
  viewer: Viewer;
  storage: "atlas" | "local";
  busy: boolean;
  onAdd: (input: NewMovieInput) => Promise<boolean>;
};

const VIEWER_NAMES: Record<Viewer, string> = {
  malu: "Malu",
  daniel: "Daniel",
  guest: "A friend",
};

const KIND_LABELS: Record<Kind, string> = {
  movie: "film",
  series: "TV series",
};

function seasonText(seasonCount: number | null): string | null {
  if (!seasonCount || seasonCount <= 0) return null;
  return `${seasonCount} ${seasonCount === 1 ? "season" : "seasons"}`;
}

function metaLine(hit: FilmHit): string {
  return (
    [hit.year, hit.kind === "series" ? KIND_LABELS.series : null, seasonText(hit.seasonCount), hit.director]
      .filter(Boolean)
      .join(" · ") || KIND_LABELS[hit.kind]
  );
}

export function AddFilm({ viewer, storage, busy, onAdd }: AddFilmProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FilmHit[]>([]);
  const [status, setStatus] = useState<"idle" | "searching" | "error">("idle");
  const [chosen, setChosen] = useState<FilmHit | null>(null);
  const [note, setNote] = useState("");
  const [recommend, setRecommend] = useState(viewer === "malu");

  const [manual, setManual] = useState(false);
  const [manualKind, setManualKind] = useState<Kind>("movie");
  const [manualTitle, setManualTitle] = useState("");
  const [manualYear, setManualYear] = useState("");
  const [manualMaker, setManualMaker] = useState("");
  const [manualPoster, setManualPoster] = useState("");
  const [manualError, setManualError] = useState("");

  useEffect(() => {
    setRecommend(viewer === "malu");
  }, [viewer]);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setStatus("idle");
      return;
    }

    setStatus("searching");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("search failed");
        const data = await response.json();
        setResults(Array.isArray(data.results) ? data.results : []);
        setStatus("idle");
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setResults([]);
          setStatus("error");
        }
      }
    }, 380);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  function pick(film: FilmHit) {
    setChosen(film);
    setNote("");
    setResults([]);
    setQuery("");
    setManual(false);
  }

  function openManual() {
    setManualTitle(query.trim());
    setManualYear("");
    setManualMaker("");
    setManualPoster("");
    setManualError("");
    setManual(true);
    setQuery("");
    setResults([]);
    setStatus("idle");
  }

  function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = manualTitle.trim();
    if (!title) {
      setManualError("The title cannot be empty.");
      return;
    }
    const year = manualYear.trim();
    if (year && !/^(1[89]\d{2}|20\d{2})$/.test(year)) {
      setManualError("The year needs four digits, like 2008.");
      return;
    }
    const posterRaw = manualPoster.trim();
    if (posterRaw && !/^https?:\/\/\S+$/i.test(posterRaw)) {
      setManualError("The image link must start with http:// or https://.");
      return;
    }

    setManualError("");
    setChosen({
      kind: manualKind,
      title: title.slice(0, 160),
      year: year || null,
      poster: posterRaw || null,
      director: manualMaker.trim().slice(0, 120) || null,
      blurb: null,
      link: null,
      seasonCount: null,
      episodeCount: null,
    });
    setNote("");
    setManual(false);
    setManualTitle("");
    setManualYear("");
    setManualMaker("");
    setManualPoster("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chosen) return;

    const added = await onAdd({
      kind: chosen.kind,
      title: chosen.title,
      year: chosen.year,
      poster: chosen.poster,
      director: chosen.director,
      blurb: chosen.blurb,
      link: chosen.link,
      seasonCount: chosen.seasonCount,
      episodeCount: chosen.episodeCount,
      recommendedByMalu: recommend,
      addedBy: VIEWER_NAMES[viewer],
      note: note.trim() || null,
    });

    if (added) {
      setChosen(null);
      setNote("");
      setQuery("");
      setResults([]);
    }
  }

  const trimmedQuery = query.trim();
  const noResults = status === "idle" && trimmedQuery.length >= 2 && results.length === 0;

  return (
    <section className="section shell" id="add">
      <div className="section-head">
        <div>
          <p className="kicker">the front desk</p>
          <h2 className="section-title">Put a film or series on the shelf</h2>
        </div>
        <p className="section-note">
          Type a title and we&rsquo;ll fetch the poster with it. Films and TV series both live here. Whoever
          adds it can leave a note — that is usually where the argument starts.
        </p>
      </div>

      <div className="add-card">
        <div className="add-grid">
          <div>
            <label className="field-label" htmlFor="film-search">
              search films and series
            </label>
            <div className="search-field">
              <SearchIcon />
              <input
                id="film-search"
                type="search"
                autoComplete="off"
                placeholder="Spirited Away, Breaking Bad, Amélie…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && results[0]) {
                    event.preventDefault();
                    pick(results[0]);
                  }
                }}
              />
              {status === "searching" && <span className="result-meta">looking…</span>}
            </div>
            <p className="hint">
              Posters come from Wikipedia, so there is no API key to babysit. Press Enter to grab the first
              match.
            </p>

            {status === "error" && (
              <p className="hint" style={{ color: "var(--persimmon)" }}>
                The film and series index is having a lie-down. Try that search again in a moment.
              </p>
            )}

            {results.length > 0 && (
              <ul className="results" aria-label="Search results">
                {results.map((film) => (
                  <li key={`${film.kind}-${film.title}-${film.year ?? "?"}`}>
                    <button
                      type="button"
                      className="result"
                      data-kind={film.kind}
                      onClick={() => pick(film)}
                    >
                      {film.poster ? (
                        <img src={film.poster} alt="" loading="lazy" referrerPolicy="no-referrer" />
                      ) : (
                        <span />
                      )}
                      <span>
                        <span className="result-title">{film.title}</span>
                        <span className="result-meta">{metaLine(film)}</span>
                      </span>
                      <span className="result-add">pick</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {noResults && (
              <p className="hint">
                Nothing found for &ldquo;{trimmedQuery}&rdquo;. You can add it by hand instead.
              </p>
            )}

            <div className="manual">
              {!manual ? (
                <button type="button" className="manual-toggle" onClick={openManual}>
                  Not on Wikipedia, or no poster? Add it by hand
                </button>
              ) : (
                <form className="manual-form" onSubmit={submitManual}>
                  <p className="manual-title">Add it by hand</p>
                  <div className="manual-grid">
                    <label className="manual-field">
                      <span className="field-label">type</span>
                      <select
                        value={manualKind}
                        onChange={(event) => setManualKind(event.target.value === "series" ? "series" : "movie")}
                      >
                        <option value="movie">Film</option>
                        <option value="series">TV series</option>
                      </select>
                    </label>
                    <label className="manual-field">
                      <span className="field-label">title</span>
                      <input
                        type="text"
                        maxLength={160}
                        placeholder="Title"
                        value={manualTitle}
                        onChange={(event) => setManualTitle(event.target.value)}
                      />
                    </label>
                    <label className="manual-field">
                      <span className="field-label">year</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="2008"
                        value={manualYear}
                        onChange={(event) => setManualYear(event.target.value)}
                      />
                    </label>
                    <label className="manual-field">
                      <span className="field-label">{manualKind === "series" ? "created by" : "directed by"}</span>
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="Name"
                        value={manualMaker}
                        onChange={(event) => setManualMaker(event.target.value)}
                      />
                    </label>
                    <label className="manual-field manual-wide">
                      <span className="field-label">image link (optional)</span>
                      <input
                        type="url"
                        inputMode="url"
                        placeholder="https://…"
                        value={manualPoster}
                        onChange={(event) => setManualPoster(event.target.value)}
                      />
                    </label>
                  </div>
                  {manualError && (
                    <p className="hint" style={{ color: "var(--persimmon)" }}>
                      {manualError}
                    </p>
                  )}
                  <div className="cta-row manual-actions">
                    <button type="submit" className="btn btn-solid btn-small">
                      Use this title
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet btn-small"
                      onClick={() => {
                        setManual(false);
                        setManualError("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {chosen ? (
            <form className="add-form" onSubmit={handleSubmit}>
              <div
                className="chosen"
                data-kind={chosen.kind}
                data-no-poster={chosen.poster ? undefined : "true"}
              >
                {chosen.poster && (
                  <img src={chosen.poster} alt={`Cover art for ${chosen.title}`} referrerPolicy="no-referrer" />
                )}
                <div>
                  <h4>{chosen.title}</h4>
                  <p className="chosen-meta">
                    {[chosen.year, KIND_LABELS[chosen.kind], seasonText(chosen.seasonCount), chosen.director]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {chosen.blurb && <p className="chosen-blurb">{chosen.blurb}</p>}
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="film-note">
                  a note, if you like
                </label>
                <textarea
                  id="film-note"
                  className="note-input"
                  maxLength={280}
                  placeholder="Rainy Sunday. Biscuits required."
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </div>

              <label className="check" data-on={recommend}>
                <input
                  type="checkbox"
                  checked={recommend}
                  onChange={(event) => setRecommend(event.target.checked)}
                />
                <span>
                  <strong>
                    {viewer === "malu" ? "I'm recommending this" : "Malu recommended this"}
                  </strong>
                  <br />
                  Counts toward Bongo and Freud&rsquo;s happiness once Daniel watches it.
                </span>
              </label>

              <div className="cta-row" style={{ marginTop: 0 }}>
                <button type="submit" className="btn btn-solid" disabled={busy}>
                  {busy ? "Putting it up…" : "Add to the shelf"}
                </button>
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => {
                    setChosen(null);
                    setQuery("");
                  }}
                >
                  Pick something else
                </button>
              </div>
            </form>
          ) : (
            <div className="empty-note">
              <span className="hand">The shelf is patient.</span>
              <p>
                Search on the left and pick a film or a TV series. It lands on the shelf with its year, its
                director or creator, and whatever you scribble in the note.
              </p>
              <p className="hint" style={{ marginTop: "auto" }}>
                {storage === "atlas"
                  ? "Shared shelf — everyone who opens this page sees the same shelf."
                  : "Local shelf — this list lives on this machine only. Add MONGODB_URI (see README) so Malu and Daniel share one list."}
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="hint" style={{ marginTop: "0.9rem" }}>
        Added as <strong>{VIEWER_NAMES[viewer]}</strong> — switch who you are in the top bar.{" "}
        <span style={{ color: "var(--persimmon)" }}>
          <CheckIcon /> nothing here needs a password.
        </span>
      </p>
    </section>
  );
}
