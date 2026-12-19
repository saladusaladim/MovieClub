"use client";

import type { CSSProperties } from "react";
import { bongoLine, freudLine, minosLine, moodLabel, type ClubStats } from "@/lib/mood";
import { HeartIcon, PawIcon } from "./icons";

const HEART_SPOTS = [
  { left: "16%", delay: "0s" },
  { left: "48%", delay: "1.3s" },
  { left: "72%", delay: "2.4s" },
  { left: "34%", delay: "3.4s" },
];

function petStyle(percent: number): CSSProperties {
  return {
    "--sat": (0.34 + (percent / 100) * 0.76).toFixed(2),
    "--bri": (0.76 + (percent / 100) * 0.28).toFixed(2),
    "--glow": (percent / 100).toFixed(2),
  } as CSSProperties;
}

function PetCard({
  name,
  tag,
  image,
  alt,
  line,
  percent,
  side,
}: {
  name: string;
  tag: string;
  image: string;
  alt: string;
  line: string;
  percent: number;
  side: "left" | "right";
}) {
  const hearts = Math.min(HEART_SPOTS.length, Math.floor(percent / 25));
  const filledPaws = Math.round(percent / 20);

  return (
    <article className="pet" style={petStyle(percent)}>
      <div className="pet-photo">
        <img
          src={image}
          alt={alt}
          width={760}
          height={760}
          style={{ objectPosition: side === "right" ? "58% 40%" : "50% 45%" }}
        />
        <div className="hearts" aria-hidden="true">
          {HEART_SPOTS.slice(0, hearts).map((spot, index) => (
            <span key={index} style={{ left: spot.left, animationDelay: spot.delay }}>
              ♥
            </span>
          ))}
        </div>
      </div>

      <div className="pet-body">
        <div className="pet-name">
          <h3>{name}</h3>
          <span className="pet-tag">{tag}</span>
        </div>
        <p className="pet-line">{line}</p>
        <div className="pet-foot">
          <div className="paws" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <PawIcon key={index} className="paw" filled={index < filledPaws} />
            ))}
          </div>
          <span className="pet-score">{percent}% happy</span>
        </div>
      </div>
    </article>
  );
}

export function MoodBoard({ stats }: { stats: ClubStats }) {
  const percent = stats.percent;

  return (
    <section className="section shell" id="pets">
      <div className="section-head">
        <div>
          <p className="kicker">the happiness meter</p>
          <div className="mood-headline">
            <h2 className="section-title">Bongo &amp; Freud</h2>
            <p className="mood-percent">
              {percent}
              <span>%</span>
            </p>
          </div>
        </div>
        <p className="section-note">
          The pets only count <em>Malu&rsquo;s</em> picks. Every one Daniel watches moves the house a little
          closer to bliss.{" "}
          {stats.picks === 0
            ? "Malu hasn't picked anything yet, so nobody can be disappointed."
            : `${stats.watchedPicks} of ${stats.picks} of Malu's picks watched.`}
        </p>
      </div>

      <div
        className="meter"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Bongo and Freud's happiness"
      >
        <div className="meter-fill" style={{ width: `${percent}%` }} />
      </div>
      <div className="meter-scale">
        <span>doorway, facing away</span>
        <span>{moodLabel(percent)}</span>
        <span>liftoff</span>
      </div>

      <div className="pet-grid">
        <PetCard
          name="Bongo"
          tag="terrier · optimist"
          image="/art/bongo.jpg"
          alt="Bongo the scruffy terrier, grinning"
          line={bongoLine(percent)}
          percent={percent}
          side="left"
        />
        <PetCard
          name="Freud"
          tag="cat · critic"
          image="/art/freud.jpg"
          alt="Freud the ginger and white cat, eyes closed and content"
          line={freudLine(percent)}
          percent={percent}
          side="right"
        />
      </div>

      <div className="minos" style={petStyle(percent)}>
        <img src="/art/minos.jpg" alt="Minos the black dog" width={760} height={760} />
        <div>
          <strong>Minos</strong>
          <p>{minosLine(percent)}</p>
        </div>
        <span className="pet-score" style={{ marginLeft: "auto" }}>
          {percent === 100 ? "awake" : "asleep"}
        </span>
      </div>

      {percent >= 100 && (
        <div className="celebrate">
          <HeartIcon />
          <span>
            <strong>The house is officially happy.</strong> Every one of Malu&rsquo;s picks has been watched.
            Bongo is airborne, Freud is on your chest, and the kettle is already on.
          </span>
        </div>
      )}

    </section>
  );
}
