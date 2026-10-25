import type { Movie } from "./types";

export type ClubStats = {
  total: number;
  watched: number;
  picks: number;
  watchedPicks: number;
  percent: number;
};

/** Bongo and Freud only care about the films Malu chose. Everything else is just Daniel's business. */
export function clubStats(movies: Movie[]): ClubStats {
  const picks = movies.filter((movie) => movie.recommendedByMalu);
  const watchedPicks = picks.filter((movie) => movie.watched);
  const percent = picks.length === 0 ? 0 : Math.round((watchedPicks.length / picks.length) * 100);

  return {
    total: movies.length,
    watched: movies.filter((movie) => movie.watched).length,
    picks: picks.length,
    watchedPicks: watchedPicks.length,
    percent,
  };
}

export function moodLabel(percent: number): string {
  if (percent >= 100) return "the house is happy";
  if (percent >= 75) return "delighted";
  if (percent >= 50) return "content";
  if (percent >= 25) return "cautiously hopeful";
  if (percent > 0) return "suspicious";
  return "deeply unimpressed";
}

function band(percent: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (percent >= 100) return 5;
  if (percent >= 75) return 4;
  if (percent >= 50) return 3;
  if (percent >= 25) return 2;
  if (percent > 0) return 1;
  return 0;
}

const BONGO_LINES = [
  "Bongo has draped himself across your feet, facing away. This is not affection.",
  "Bongo brought you a stick, then remembered he was disappointed in you.",
  "Rug spins have started. Small ones. He is trying to be cool about it.",
  "Bongo has found his good stick and is presenting it with both paws.",
  "Bongo is doing laps around the sofa. The cushions are no longer safe.",
  "Bongo has achieved liftoff. Please remain calm and do not touch the remote.",
];

const FREUD_LINES = [
  "Freud is sitting in the doorway with his back to you, tail flicking.",
  "One eye opened. It closed again immediately. No further comment.",
  "Freud has moved to the warm side of the sofa. Baby steps.",
  "Freud is purring — quietly, so as not to encourage you.",
  "Freud has made a nest of your jumper. Take that as a compliment.",
  "Freud is making bread on your chest. You are now legally trapped.",
];

const MINOS_LINES = [
  "Minos is asleep. He does not know a film club exists.",
  "Minos is asleep. One ear has turned toward the sofa, just in case.",
  "Minos is asleep. Two ears now. That's as far as he goes.",
  "Minos is asleep, but closer to the rug than usual.",
  "Minos is asleep beside the shelf. Proximity is affection.",
  "Minos opened one eye. This is the highest honour available in this house.",
];

export function bongoLine(percent: number): string {
  return BONGO_LINES[band(percent)];
}

export function freudLine(percent: number): string {
  return FREUD_LINES[band(percent)];
}

export function minosLine(percent: number): string {
  return MINOS_LINES[band(percent)];
}

const BONGO_TOASTS = [
  "Bongo watched you write it down and sighed.",
  "Bongo has added it to his mental list of Things That Take Attention Away From Him.",
  "Bongo's tail did one small, reluctant wag.",
  "Bongo knocked a cushion off the sofa in celebration.",
  "Bongo is running around the coffee table. He will deny it later.",
];

const FREUD_TOASTS = [
  "Freud has not moved. He has noticed, though.",
  "Freud blinked slowly. In cat, that is practically applause.",
  "Freud purred once, which he considers a standing ovation.",
  "Freud is on the arm of the chair now, supervising.",
  "Freud has fallen asleep on your lap. You are excused from dishes.",
];

export function watchToast(percent: number, title: string): { title: string; text: string } {
  const index = Math.min(levelIndex(percent), 4);
  const pet = title.length % 2 === 0 ? BONGO_TOASTS[index] : FREUD_TOASTS[index];
  return {
    title: `Logged: ${title}`,
    text: `${pet} The pets are ${percent}% happy with Daniel's progress.`,
  };
}

function levelIndex(percent: number): number {
  if (percent >= 100) return 4;
  if (percent >= 75) return 4;
  if (percent >= 50) return 3;
  if (percent >= 25) return 2;
  if (percent > 0) return 1;
  return 0;
}
