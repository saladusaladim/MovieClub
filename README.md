# Malu's Movieclub

A very small film club with a very large sofa. Malu picks the films and TV series, Daniel watches them,
and **Bongo** (terrier) and **Freud** (cat) keep score from the armchair. **Minos** (black dog)
is asleep, but he notices eventually.

Built with Next.js (App Router) + TypeScript, styled by hand with warm paper, sunlit gradients,
letterpress texture and the friendliest serif available. Films and series get their artwork from
Wikipedia, so there is no API key, no image CDN and nothing to renew.

---

## What it does

- **Search any film or TV series and add it** — results show the real poster, year, and the
director (films) or creator (series). Series are marked with a small “TV series” badge on the shelf,
  and show how many seasons they have when Wikipedia knows it.
- **Add it by hand** — if a title is not on Wikipedia, or has no image, type it in yourself. An image
  link is optional.
- **The shelf** — a filterable poster grid (All / Films / Series, plus Everything / To watch / Watched /
  Malu's picks), with optional handwritten notes that can be added or edited after the fact.
- **Daniel's watch log** — one click marks a film watched (and un-marks it again if he lied). For a
  series with a known season count, each click logs one season (“Watch season 2”), and the show counts
  as watched once every season is done. Undo a season with one click.
- **The happiness meter** — 0–100%, calculated only from *Malu's picks* that Daniel has watched.
  Bongo and Freud change expression, dialogue, paw rating, floating hearts and glow as the number
  rises; at 100% the house is officially happy and both pets get a small celebration. Minos wakes up.
- **Who's here** — a soft Malu / Daniel / Friend switch in the top bar. It changes the labels and
  remembers your choice in the browser; there is no password anywhere.
- Seed films — the shelf starts with four films so it doesn't look like a bare room. Remove them
  with the `remove` button on each card.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Without a database the shelf is stored in `.data/movies.json` and only exists on your machine —
the UI says so in the add-a-film panel. That is perfect for trying the site.

## Make it shared (MongoDB Atlas, free)

The shared shelf needs one thing: a MongoDB connection string. Atlas's M0 cluster is free forever
and plenty for a film club.

1. Create a free cluster at <https://www.mongodb.com/atlas> (M0, any region).
2. **Database Access** → add a user with a password.
3. **Network Access** → allow `0.0.0.0/0` so Vercel's serverless functions can reach it
   (or add Vercel's IP ranges if you prefer).
4. **Connect → Drivers** → copy the `mongodb+srv://…` string, replacing `<password>`.
5. Put it in `.env.local` in this folder:

   ```bash
   MONGODB_URI="mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority"
   ```

6. Restart `npm run dev`. The add-a-film panel should now say “Shared shelf”.

The database name defaults to `malus_movieclub`; set `MONGODB_DB` to change it. Two collections are
used: `movies` (one document per film, so simultaneous edits can't clobber each other) and `meta`
(a single marker that remembers the starter shelf was already created).

## Deploy to Vercel

1. Push this folder to a Git repository (GitHub/GitLab/Bitbucket).
2. In Vercel: **Add New → Project → Import** the repository. Next.js is detected automatically;
   no build settings need changing.
3. Before the first deploy, add an environment variable:
   **Settings → Environment Variables → `MONGODB_URI`** = your Atlas string.
4. Deploy. Open the URL, add a film, and check it appears in a private window too — that proves the
   shared shelf is connected.

If you skip the environment variable the site still runs, but Vercel's filesystem is read-only, so
the shelf falls back to per-instance memory: films will appear to vanish. `MONGODB_URI` is the one
setting that makes it real.

Or with the CLI:

```bash
npx vercel            # first deploy, links the project
npx vercel env add MONGODB_URI
npx vercel --prod
```

## How the happiness number works

```
happiness = watched films and series that Malu recommended / all titles Malu recommended × 100
```

Films Daniel adds himself never move the meter — that is the whole joke. With no picks yet the
meter reads 0% and the pets are pointedly unimpressed.

## Where things live

| Path | What it is |
| --- | --- |
| `app/page.tsx` | Loads the shelf on the server and hands it to the client |
| `components/ClubApp.tsx` | Client state: add / watch / remove, toasts, viewer switch |
| `components/MoodBoard.tsx` | The happiness meter and the three pet cards |
| `components/AddFilm.tsx` | Search, poster preview, note and “Malu recommends” |
| `components/Shelf.tsx` | Filterable poster grid, season progress and note editing |
| `lib/wikipedia.ts` | Keyless film, series and poster search |
| `lib/store.ts` | MongoDB when configured, local JSON otherwise |
| `lib/mood.ts` | Happiness bands and all the pets' dialogue |
| `public/art/` | The illustration crops used across the page |

## Notes

- Posters are hot-linked from `upload.wikimedia.org` and each poster opens its film's Wikipedia
  page. Fair-use posters on Wikipedia are low resolution, so they look soft on very large screens.
- `Inspiration/` holds the original artwork the crops in `public/art/` came from. It is not used by
  the site directly.
- All pet dialogue, seed films and notes live in `lib/mood.ts` and `lib/seed.ts` — easy to make
  more personal.
