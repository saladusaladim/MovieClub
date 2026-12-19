"use client";

import { FilmIcon } from "./icons";
import type { Viewer } from "@/lib/types";

const VIEWERS: Array<{ id: Viewer; label: string }> = [
  { id: "malu", label: "Malu" },
  { id: "daniel", label: "Daniel" },
  { id: "guest", label: "Friend" },
];

type HeaderProps = {
  viewer: Viewer;
  onViewerChange: (viewer: Viewer) => void;
};

export function Header({ viewer, onViewerChange }: HeaderProps) {
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <a className="brand" href="#top" aria-label="Malu's Movieclub, back to the top">
          <span className="brand-mark">
            <FilmIcon />
          </span>
          <span className="brand-text">
            <span className="brand-title">Malu&rsquo;s Movieclub</span>
            <span className="brand-sub">three pets · one sofa</span>
          </span>
        </a>

        <nav className="nav" aria-label="Sections">
          <a href="#pets">The pets</a>
          <a href="#add">Add a film or series</a>
          <a href="#shelf">The shelf</a>
        </nav>

        <div className="viewer" role="group" aria-label="Who is using the club right now">
          <span className="viewer-label">signed in as</span>
          {VIEWERS.map((option) => (
            <button
              key={option.id}
              type="button"
              className="viewer-btn"
              data-active={viewer === option.id}
              aria-pressed={viewer === option.id}
              onClick={() => onViewerChange(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
