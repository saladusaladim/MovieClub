"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { FilmHit, NewMovieInput, Viewer } from "@/lib/types";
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

export function AddFilm({ viewer, storage, busy, onAdd }: AddFilmProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FilmHit[]>([]);
  const [status, setStatus] = useState<"idle" | "searching" | "error">("idle");
  const [chosen, setChosen] = useState<FilmHit | null>(null);
  const [note, setNote] = useState("");
  const [recommend, setRecommend] = useState(viewer === "malu");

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
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chosen) return;

    const added = await onAdd({
      title: chosen.title,
      year: chosen.year,
      poster: chosen.poster,
      director: chosen.director,
      blurb: chosen.blurb,
      link: chosen.link,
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

  return (
    <section className="section shell" id="add">
      <div className="section-head">
        <div>
          <p className="kicker">the front desk</p>
          <h2 className="section-title">Put a film on the shelf</h2>
        </div>
        <p className="section-note">
          Type a title and we&rsquo;ll fetch the poster with it. Whoever adds it can leave a note — that is
          usually where the argument starts.
        </p>
      </div>

      <div className="add-card">
        <div className="add-grid">
          <div>
            <label className="field-label" htmlFor="film-search">
              search any film
            </label>
            <div className="search-field">
              <SearchIcon />
              <input
                id="film-search"
                type="search"
                autoComplete="off"
                placeholder="Spirited Away, Amélie, Chungking Express…"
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
                The film index is having a lie-down. Try that search again in a moment.
              </p>
            )}

            {results.length > 0 && (
              <ul className="results" aria-label="Search results">
                {results.map((film) => (
                  <li key={`${film.title}-${film.year ?? "?"}`}>
                    <button type="button" className="result" onClick={() => pick(film)}>
                      {film.poster ? (
                        <img src={film.poster} alt="" loading="lazy" referrerPolicy="no-referrer" />
                      ) : (
                        <span />
                      )}
                      <span>
                        <span className="result-title">{film.title}</span>
                        <span className="result-meta">
                          {[film.year, film.director].filter(Boolean).join(" · ") || "film"}
                        </span>
                      </span>
                      <span className="result-add">pick</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {chosen ? (
            <form className="add-form" onSubmit={handleSubmit}>
              <div className="chosen">
                {chosen.poster && (
                  <img src={chosen.poster} alt={`Poster for ${chosen.title}`} referrerPolicy="no-referrer" />
                )}
                <div>
                  <h4>{chosen.title}</h4>
                  <p className="chosen-meta">
                    {[chosen.year, chosen.director].filter(Boolean).join(" · ") || "An unspecified film"}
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
                Search on the left and pick a poster. It lands on the shelf with its year, its director and
                whatever you scribble in the note.
              </p>
              <p className="hint" style={{ marginTop: "auto" }}>
                {storage === "atlas"
                  ? "Shared shelf — everyone who opens this page sees the same films."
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
