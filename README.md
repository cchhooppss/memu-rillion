# Memu-rillion · the Christmas dive

[Play Memu-rillion](https://cchhooppss.github.io/memu-rillion/) · [Public repository](https://github.com/cchhooppss/memu-rillion)

A small React + TypeScript + Vite trivia gift game. Eight personal questions, original Krillion ocean/creature assets, Christmas decorations, mystery clues, and unlimited replay. No backend or external runtime requests.

## Run

```sh
npm install
npm run dev
```

Open the address printed by Vite (normally http://localhost:5173).

## Personalize

Edit **`src/content.ts`**:

- `gift` contains the ending message, answer timer (25 seconds), and depth per question (1,000 metres).
- `questions` contains eight prompts, each with one `answer`, optional aliases, and a `clue` title and text.
- The questions cover the squirrels, Luna sunrises, countries travelled, happy hour, Lisbon, oysters, the tasting experience, and a Christmas greeting. Each pop-up contains your custom clue text. The final screen reveals the Hawkesbury River oyster farm experience with a Santa-hat oyster and your Christmas message.
- Number answers accept digits or words (`3` / `three`, `2` / `two`).
- Answers use escaped, anchored, case-insensitive regexes. Capitalisation, extra whitespace, and `&` for `and` are accepted. Both squirrel names are required; either order is accepted.
- Minor spelling mistakes offer a correction to confirm. The timer keeps running until confirmation. Missing names or unrelated answers are not automatically corrected.

Wrong answers allow another attempt while time remains. Timing out resets all progress and immediately starts question one with a fresh timer. There is no skip. Each correct answer plays the diving animation, adds 1,000 metres, then reveals that question's clue. The next timer only starts after continuing from the clue. Eight correct answers reach 8,000 metres; the ocean scenery scales to the full journey.

Progress is saved in localStorage when available. Refreshing preserves correct answers and the active deadline; the timer continues while the tab is closed or hidden. An expired saved attempt restarts from question one. Refreshing during a dive shows its clue without adding progress twice. Replay starts a fresh attempt with the same questions. The home button returns to the start screen. The trivia save key is separate from old rarity-game saves. When replacing the content, change `SAVE_KEY` in `src/game.ts` to invalidate old progress.

## Verify

```sh
npx playwright install chromium
npm test
npm run build
```

## Deploy

### GitHub Pages (free with a public repository)

1. Create an empty **public** GitHub repository, for example `memu-rillion`. Do not initialize it with a README.
2. In the repository, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. From this project folder, push your code (replace `YOUR_USERNAME`):

   ```sh
   git init -b main
   git add .
   git commit -m "Add Christmas oyster adventure"
   git remote add origin https://github.com/YOUR_USERNAME/memu-rillion.git
   git push -u origin main
   ```

4. Open the repository's **Actions** tab and wait for **Deploy to GitHub Pages** to finish.
5. Your site will be available at `https://YOUR_USERNAME.github.io/memu-rillion/`. Settings → Pages also displays the exact URL.

Every subsequent push to `main` rebuilds and redeploys the game. No purchased domain or backend is needed. The included workflow reads the correct base path from GitHub Pages, including for a `YOUR_USERNAME.github.io` repository.

### Other static hosts

Cloudflare Pages, Netlify, and Vercel can also host the build:

- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22.12 or newer

For manual deployment, build and upload the contents of `dist`. All assets are served from the same host. Root hosting works by default; for a subdirectory use `BASE_PATH=/your-subdirectory/ npm run build`. GitHub Actions sets this automatically. No application API keys or backend services are needed.

See **`ASSETS.md`** for original asset attribution and reuse status. This repository deploys to GitHub Pages through the included GitHub Actions workflow.
