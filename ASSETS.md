# Asset provenance

Reference: https://krillion.io/ (inspected 21 December 2026).

The following original assets are stored locally in `public/assets/`:

| Local files | Original location |
| --- | --- |
| `bg-sky.webp`, `bg-sky-upper-clean.webp`, `bg-top.webp`, `bg-mid.webp`, `bg-trench.webp` | `https://krillion.io/gen/optimized/v1/<filename>` |
| `plankton.png`, `tooclever.png`, `schooler.png`, `rare.png`, `deepcut.png`, `krillion.png` | `https://krillion.io/tiers/<filename>` |
| `water-bg.webp` | `https://krillion.io/water-bg.webp` |
| `vt323.woff2` | The VT323 font served by the reference site at `/_next/static/media/0c8c4ded07fff55c-s.p.2tcyrya9o07vu.woff2` |

The `ds-*` animation keyframes in `src/styles.css` are reproduced from the reference site's public stylesheet `/_next/static/chunks/13u1qt5rrpzaw.css`. The title treatment also follows that stylesheet. Ocean movement and the game flow are reimplemented; this is not the original canvas engine or backend. Christmas decorations are local CSS.

These files are credited to their original creators; downloading public assets does not establish a reuse license. No license grant for Krillion artwork was found during inspection. Confirm permission for public reuse before publishing. VT323 is an open-source font; its OFL license is included alongside the font.

`src/Ocean.tsx` locally renders fish silhouettes, marine snow, bubbles, deep-water light chains, and a wreck inspired by the original canvas scenery. Background artwork is layered by depth; the canvas pauses when hidden and renders a still scene for reduced-motion preferences.

This project is an unofficial personal gift, not an official Krillion release.

`public/assets/christmas-oyster.svg` is a custom illustration created for this gift: a smiling oyster in a Santa hat.
