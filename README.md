# Forge

A motivational-quote foundry. Browse lines on growth, resilience, grit, determination, and a positive mind, filter them by mood, and strike one line or a set of five into steel plates. Plates, pins, and saved quotes are stored in Postgres (PGlite on this machine). Graphics are drawn in the browser. The author is painted on every plate, including batch files and shared links.

## Run

Node 20 or newer.

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173/. On this machine the signed-in viewer is simulated (`cursor/identity.dev.ts`). A published app uses Cursor sign-in instead.

```bash
npm run build
```

The build is a Next.js app. `cursor-app.json` asks the host for Postgres. Saved plates survive restarts there. Locally they live in `.pglite/`, which is gitignored.

Custom backgrounds call OpenAI from the server with `OPENAI_API_KEY`. Until that secret is set, generation explains that it is unavailable and the 12-image library still works.

## Library backgrounds

`public/backgrounds/` holds twelve 1024×1024 JPEGs. Moods: Fiery (forge sparks, molten pour, anvil and hammer, ember bokeh), Epic (summit dawn, lighthouse storm, runner sunrise, desert road), Calm (misty forest, chess king), Night (city night, starfield). The press can also take an uploaded JPEG or PNG.

## Also in the app

- Mood chips (grit, hope, focus, courage, calm, drive, joy, wisdom, strength), keyword search, and Strike a quote.
- Batch mode, up to five quotes, including a themed set for one mood. Story size is 1080×1920. Download writes a zip.
- Each saved plate has a `/share/:id` link. Publishing lists it on the gallery. Pinning adds it to My rack with your saved quotes.

## Scrape

The committed file `src/data/quotes.json` is the seed. The app loads it locally. Re-collect it with:

```bash
npm run scrape
```

`scripts/scrape.mjs` does three things:

1. Reads [Wikiquote's robots.txt](https://en.wikiquote.org/robots.txt) and only requests article URLs under `/wiki/`. Those are allowed for a normal user agent. `/w/` is disallowed, so the script never calls the MediaWiki API.
2. Waits 1.6 seconds between article requests and sends a descriptive User-Agent.
3. Calls the ZenQuotes free API **once** (`https://zenquotes.io/api/quotes`). ZenQuotes does not publish a robots.txt (the URL redirects). Their docs allow the free tier at 5 requests per 30 seconds if you link back to [zenquotes.io](https://zenquotes.io/). Forge does that in the footer.

The script refuses to overwrite the seed if it ends up with fewer than 100 quotes.

## Data format

`src/data/quotes.json` is an array. Each object:

| Field | Meaning |
| --- | --- |
| `id` | Stable id, `q-` plus 10 hex chars from the normalized text |
| `text` | The quotation, whitespace collapsed. Nothing here was invented |
| `author` | The name given by the source. `Unknown` when the source names nobody, or marks the line unknown / merely attributed |
| `topic` | Primary theme, one of the five ids below |
| `tags` | One or more theme ids. A line is tagged when its own words match that theme |
| `sourceName` | `Wikiquote` or `ZenQuotes` |
| `sourceUrl` | Wikiquote article, or `https://zenquotes.io/` |

Theme ids: `growth-mindset`, `resilience`, `grit`, `determination`, `positive-mindset`.

Duplicates are merged on normalized text. Wikiquote is fetched first, so a line that also appears in ZenQuotes keeps the Wikiquote URL.

## Sources

Wikiquote theme articles (CC BY-SA pages; each card links to the article the line came from):

Perseverance, Adversity, Endurance, Patience, Failure, Strength, Courage, Fortitude, Tenacity, Discipline, Willpower, Persistence, Self-discipline, Determination, Ambition, Effort, Resolution, Purpose, Success, Learning, Knowledge, Practice, Mistakes, Curiosity, Improvement, Progress, Experience, Potential, Optimism, Hope, Happiness, Attitude, Confidence, Gratitude, Joy, Cheerfulness, Positive thinking, Belief.

Some of those titles redirect at one another. The scraper keeps the first copy of a line and drops the repeat.

The committed seed has **504** quotations, all from those Wikiquote articles. Counts by primary theme: growth mindset 142, positive mindset 140, resilience 108, determination 84, grit 30. A line can carry more than one tag, so the chips in the app count higher.

ZenQuotes is part of the scraper. When `https://zenquotes.io/api/quotes` answers, theme-matching lines from that one batch are added and the footer credits them, which is what the free tier requires. On the run that wrote this seed the host timed out, so the file is Wikiquote-only. Run `npm run scrape` again later to pick them up.

## The app

- **Collection.** Riveted plates, theme chips, search across text and author, sort, a random “Strike a quote” draw, and favorites in `localStorage` (`forge.favorites.v1`). “Forge it” opens the press with that line.
- **Press.** Canvas plate in Ember, Molten, or Cold Steel. Sizes: square 1080×1080, portrait 1080×1350, story 1080×1920, landscape 1200×675, wide 1920×1080. Type size is fitted so the line wraps inside the plate. Download PNG, copy the image (with a message if the browser cannot put an image on the clipboard), and copy a caption with the quote, author, and hashtags. The FORGE mark can be turned off.

Fonts (OFL) are bundled with Fontsource: Anton, Bebas Neue, and Oswald. The dev server and the canvas do not need Google Fonts at runtime.
