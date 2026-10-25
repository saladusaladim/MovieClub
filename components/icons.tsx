type IconProps = { className?: string };

export function PawIcon({ className, filled }: IconProps & { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="currentColor"
      width="16"
      height="16"
      data-filled={filled ? "true" : undefined}
    >
      <ellipse cx="6.4" cy="8.4" rx="2.05" ry="2.6" />
      <ellipse cx="11.4" cy="6.2" rx="2.05" ry="2.8" />
      <ellipse cx="16.6" cy="7.4" rx="2.05" ry="2.6" />
      <ellipse cx="20.4" cy="12" rx="1.7" ry="2.1" />
      <path d="M11.6 11.2c3.4 0 6.2 2.6 6.2 5.2 0 2.1-1.8 3.4-4 3.4-1.1 0-1.7-.45-2.2-.45s-1.1.45-2.2.45c-2.2 0-4-1.3-4-3.4 0-2.6 2.8-5.2 6.2-5.2Z" />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="11" cy="11" r="6.4" />
      <path d="m15.8 15.8 4.2 4.2" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

export function FilmIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="M7.5 4.5v15M16.5 4.5v15M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21" />
    </svg>
  );
}

export function HeartIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" width="14" height="14" fill="currentColor">
      <path d="M12 20.4c-.4 0-.8-.15-1.1-.42C7.3 16.9 3.6 13.7 3.6 9.8 3.6 6.9 5.8 5 8.3 5c1.5 0 2.8.7 3.7 1.9C12.9 5.7 14.2 5 15.7 5c2.5 0 4.7 1.9 4.7 4.8 0 3.9-3.7 7.1-7.3 10.2-.3.27-.7.42-1.1.42Z" />
    </svg>
  );
}

/** Circular letterpress badge in the hero, spinning very slowly. */
export function PetStamp() {
  return (
    <svg className="stamp-badge" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id="badge-arc" d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0" />
      </defs>
      <circle cx="60" cy="60" r="56" />
      <text>
        <textPath href="#badge-arc" startOffset="0">
          bongo · freud · minos · est. 2026 ·
        </textPath>
      </text>
      <g transform="translate(46 44) scale(1.15)" fill="currentColor">
        <ellipse cx="6.4" cy="8.4" rx="2.05" ry="2.6" />
        <ellipse cx="11.4" cy="6.2" rx="2.05" ry="2.8" />
        <ellipse cx="16.6" cy="7.4" rx="2.05" ry="2.6" />
        <path d="M11.6 11.2c3.4 0 6.2 2.6 6.2 5.2 0 2.1-1.8 3.4-4 3.4-1.1 0-1.7-.45-2.2-.45s-1.1.45-2.2.45c-2.2 0-4-1.3-4-3.4 0-2.6 2.8-5.2 6.2-5.2Z" />
      </g>
    </svg>
  );
}
