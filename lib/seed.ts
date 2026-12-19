import type { Movie } from "./types";

/** A tiny starter shelf so the club does not open with bare walls. Everything can be removed. */
export function seedMovies(): Movie[] {
  const now = Date.now();
  const at = (offsetMinutes: number) => new Date(now - offsetMinutes * 60_000).toISOString();

  return [
    {
      id: "seed-spirited-away",
      kind: "movie",
      seasonCount: null,
      episodeCount: null,
      seasonsWatched: 0,
      title: "Spirited Away",
      year: "2001",
      poster: "https://upload.wikimedia.org/wikipedia/en/d/db/Spirited_Away_Japanese_poster.png",
      director: "Hayao Miyazaki",
      blurb:
        "A ten-year-old girl wanders into a world of spirits and must work in a bathhouse to free her parents.",
      link: "https://en.wikipedia.org/wiki/Spirited_Away",
      recommendedByMalu: true,
      addedBy: "Malu",
      note: "For a rainy Sunday. Bongo falls asleep at the train scene, every time.",
      watched: false,
      watchedAt: null,
      createdAt: at(180),
    },
    {
      id: "seed-in-the-mood-for-love",
      kind: "movie",
      seasonCount: null,
      episodeCount: null,
      seasonsWatched: 0,
      title: "In the Mood for Love",
      year: "2000",
      poster: "https://upload.wikimedia.org/wikipedia/en/4/45/In_the_Mood_for_Love_movie.jpg",
      director: "Wong Kar-wai",
      blurb:
        "Two neighbours in 1960s Hong Kong form a quiet, aching bond after discovering their spouses are having an affair.",
      link: "https://en.wikipedia.org/wiki/In_the_Mood_for_Love",
      recommendedByMalu: true,
      addedBy: "Malu",
      note: "Watch it late, with the lights low and the phone in another room.",
      watched: false,
      watchedAt: null,
      createdAt: at(120),
    },
    {
      id: "seed-amelie",
      kind: "movie",
      seasonCount: null,
      episodeCount: null,
      seasonsWatched: 0,
      title: "Amélie",
      year: "2001",
      poster: "https://upload.wikimedia.org/wikipedia/en/5/53/Amelie_poster.jpg",
      director: "Jean-Pierre Jeunet",
      blurb:
        "A shy Parisian waitress quietly rearranges the lives of the people around her, and hesitates over her own.",
      link: "https://en.wikipedia.org/wiki/Am%C3%A9lie",
      recommendedByMalu: true,
      addedBy: "Malu",
      note: "The crème brûlée crack is the whole film, honestly.",
      watched: true,
      watchedAt: at(30),
      createdAt: at(60),
    },
    {
      id: "seed-grand-budapest",
      kind: "movie",
      seasonCount: null,
      episodeCount: null,
      seasonsWatched: 0,
      title: "The Grand Budapest Hotel",
      year: "2014",
      poster: "https://upload.wikimedia.org/wikipedia/en/1/1c/The_Grand_Budapest_Hotel.png",
      director: "Wes Anderson",
      blurb:
        "A legendary concierge and his lobby boy chase a stolen painting across a pastel, pre-war Europe.",
      link: "https://en.wikipedia.org/wiki/The_Grand_Budapest_Hotel",
      recommendedByMalu: false,
      addedBy: "Daniel",
      note: "My pick this time. Pink hotel, perfect symmetry, no notes.",
      watched: false,
      watchedAt: null,
      createdAt: at(20),
    },
  ];
}
