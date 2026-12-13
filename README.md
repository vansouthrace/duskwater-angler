# Slackwater at Kestrel Pier

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/vansouthrace/duskwater-angler/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/vansouthrace/duskwater-angler/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A bright-morning fishing game for the desktop browser. One pier, three spots, a turning
tide, and six minutes to turn whatever bites into 300 coins.

## How to play

1. **Pick a spot** with `←` / `→`: the Reed Beds, the Pier End, or the Deep Channel.
   The tide turns every 75 seconds and moves the hot spot — flood tide fills the reeds,
   slack water gathers fish under the boards, the ebb pulls them out to the channel.
2. **Pick a bait** with `1` / `2` / `3`: garden worm, pink shrimp, or a glow jig.
   Species genuinely prefer certain spots and baits, so the combination you choose
   decides what is likely to bite. Shrimp and jigs are limited stock.
3. **Cast**: hold `SPACE` (or the mouse) to charge, release in the green sweet zone.
   Too soft falls short, too hard overshoots — landing accuracy makes bites come faster.
4. **Read the bobber**: little dips are nibbles. Striking early scares the fish off;
   strike on the big **BITE!** and the fight starts.
5. **Play the fish**: hold to reel, but watch the tension bar. Fish bolt without
   warning and sometimes jump; reeling through a run in the red snaps the line.
   Easing off cools the tension but lets the fish recover ground.
6. **Spend the day**: every catch is counted, weighed, logged and paid in coins.
   Press `B` for the tackle shop (carbon rod, braided line, lucky lures, bait restock)
   and `L` for the catch log showing what the day was worth.

Eight original species, each with its own silhouette and temperament: Silver Sprat,
Ember Perch, Coral Mullet, Moon Bream, Reed Pike, Glass Eel, Kestrel Sturgeon and the
rare Sunspot Koi.

## Controls

| Input | Action |
|---|---|
| `SPACE` / mouse hold | charge cast · strike · hold to reel |
| `←` `→` (or `A`/`D`) | choose fishing spot |
| `1` `2` `3` | choose bait |
| `L` / `B` | catch log & tackle shop |
| `M` | mute |
| `Enter` | another morning (after the day ends) |

## Running it

The game is static files under `game/` with no build step and no network requests:
serve that folder with any static HTTP server and open `index.html` in desktop Chrome.
All art is drawn on canvas and all sound is WebAudio oscillators — no assets at all.

`node main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output`
(or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`.

## Source layout

- `game/index.html` — page shell, HUD, catch card, log/shop panel
- `game/src/game.js` — state machine: cast, nibble, bite, tension fight, day clock
- `game/src/scene.js` — all painting: sky, estuary cross-section, pier, angler, fish
- `game/src/species.js` — species, spots, baits, tides and shop data
- `game/src/audio.js` — oscillator sound effects

Screenshot staging: opening the game with `#fight`, `#cast`, `#log` or `#caught`
sets up that real game situation, which is how the entry screenshots were taken.
