[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Tidaksukasatir/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Tidaksukasatir/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# 🎣 Skyfall Lake — Anti-Gravity Fishing

A complete, original fishing game for the browser, built for the make.fun bounty
**“Make the best fishing game”** (`best-fishing-game-20261213-1200`).

Two reverse-gravity currents pour upward out of Skyfall Lake into the sky — droplets,
bubbles and even fish drift up inside them. Your lure carries its own anti-gravity
field. Switch gravity off and the lure floats up out of the water, calls down sky
species that never bite a normal lure, and can lift a hooked fish toward the dock.
But the field drains, and lifting strains the line…

## How to play

Open `game/index.html` in a desktop browser (works offline, even from `file://`),
or serve the folder with any static server. No build step, no dependencies,
no network requests — every pixel is canvas-painted and every sound is synthesized
with WebAudio at runtime.

| Input | Action |
|---|---|
| Mouse | Aim the cast (dotted trajectory preview; cyan = lands in a current) |
| Hold **Click / Space**, release | Charge cast power, then cast |
| Press on **!** | Hook the fish during the bite window |
| Hold / release **Click / Space** | Reel in — keep the tension needle in the **green**; red snaps the line |
| Hold **G** (or Shift) | **Anti-gravity field**: lure/fish float upward, sky species bite, catches haul in faster — drains the meter and strains the line while reeling |
| **P** / **M** / **R** | Pause / mute / restart after dusk |

## The round

- **2 minutes**, dawn → dusk: the sun arcs, the sky and water shift colour.
- **8 species** from Dawn Minnow to the legendary **Sky Leviathan** (1,000 pts).
  Aurora Eel, Cloud Ray and the Leviathan are *sky species* — they only bite while
  your lure is lifting (field on, or cast into a reverse-gravity current).
- Farther casts reach rarer fish; fish surge during the fight — ease off or snap.
- Score, catch count, a live **collection shelf** (✓ per species), anti-gravity
  meter, catch cards with rarity/weight/points, and a dusk results screen with a
  grade (S–D), best catch and one-click restart.

## Anti-gravity design

Gravity is a switchable tool, not decoration:

1. **Currents** — two glowing columns where physics inverts: a cast lure decelerates,
   rises, and hovers above the surface; ambient fish are lifted out of the lake and
   sky fish float inside the columns.
2. **Lure field (G)** — the same lift anywhere, limited by a draining/recharging meter.
3. **Sky species gate** — the three rarest fish exist only for a lifting lure, so the
   mechanic is required for a full collection and top score.
4. **Reel lift tradeoff** — holding G while fighting hauls the fish in and lifts it
   visibly out of the water, but tension climbs faster: lift too long and the line snaps.

## Layout

```
main.ts                  Node 22 entry: copies game/ + screenshots/, writes dossier.json
vendor/makefun-game.ts   vendored make.fun dossier library (unchanged)
game/index.html          page shell
game/style.css           page styling
game/src/main.js         game state, input, physics, HUD, screens
game/src/art.js          all canvas scenery/fish/angler painting
game/src/fish.js         species table + weighted bite picker
game/src/audio.js        WebAudio synth sound bank (no audio files)
screenshots/             4 real renders (title, anti-gravity cast, reel lift, catch)
```

Hand in with: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
(Node 22; writes `out/dossier.json` beside copies of `game/` and `screenshots/`).

## License

MIT — see [LICENSE](LICENSE).
