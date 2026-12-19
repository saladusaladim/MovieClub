import { PetStamp } from "./icons";

export function Hero() {
  return (
    <section className="shell hero" id="top">
      <div className="hero-copy">
        <p className="eyebrow">a very small film club</p>
        <h1>
          <em>Malu&rsquo;s</em>
          <br />
          Movieclub
        </h1>
        <svg className="hero-underline" viewBox="0 0 300 18" aria-hidden="true">
          <path
            d="M4 12.5c44-6.4 118-8.6 176-6.8 46 1.5 84 4.6 116 7.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>

        <p className="lede">
          Malu picks the films and series. Daniel watches them. <strong>Bongo and Freud</strong> keep score
          from the armchair, and they are not subtle about it. Add anything to the shelf — the poster comes
          with it.
        </p>

        <div className="cta-row">
          <a className="btn btn-solid" href="#add">
            Add a film or series
          </a>
          <a className="btn btn-ghost" href="#shelf">
            Browse the shelf
          </a>
        </div>

        <p className="hand" style={{ marginTop: "1.5rem" }}>
          &ldquo;We only watch films nobody has to explain.&rdquo;
        </p>
      </div>

      <div className="hero-art">
        <figure className="polaroid">
          <span className="tape tape-tl" aria-hidden="true" />
          <span className="tape tape-br" aria-hidden="true" />
          <img
            src="/art/trio.jpg"
            alt="Bongo the terrier, Freud the ginger cat and Minos the black dog gathered around a table of dough"
            width={1024}
            height={1024}
          />
          <figcaption className="hand">
            Bongo, Freud &amp; Minos — waiting for the opening credits.
          </figcaption>
        </figure>
        <PetStamp />
      </div>
    </section>
  );
}
