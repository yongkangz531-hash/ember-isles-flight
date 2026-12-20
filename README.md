![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/yongkangz531-hash/ember-isles-flight/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/yongkangz531-hash/ember-isles-flight/reward.svg)

# EMBER ISLES — Sunset Courier

Entry for the make.fun bounty [Make the best flight game](https://make.fun/c/best-flight-game-20261220-1200).

A sunset archipelago courier game: fly **18 sorties** between **12 named islands**
in **4 unlockable aircraft**, through gold rings, canyon gates, mail drops,
sea rescues, photo surveys, formation turns, night landings and storm posts.
Career stars (54), a twelve-isle flight logbook, 24 achievements and six paint
schemes persist in `localStorage`. Day, dusk, night and storm light; chase and
cockpit views with six working instruments; a flight model with throttle,
pitch, roll, rudder, flaps, gear, brakes, stall, gusts, fuel, airframe damage
and graded touchdowns. Every pixel is painted in code and every sound is
synthesised with WebAudio — fully offline, no external assets.

## Play

Serve the folder statically and open `game/index.html`, or run `node serve.ts`
and visit http://localhost:8080. Keyboard and mouse: W/S throttle, arrows or
mouse to bank and climb, Q/E rudder, F flaps, G gear, B brakes, Space to drop
mail or take a photo, C for cockpit view, H for the hangar and logbook.

## Layout

- `game/` — the static game (`index.html` plus ES modules under `game/src/`,
  one job per file: world data, sky painting, aircraft painting, HUD, screens,
  flight model, audio synthesis)
- `screenshots/` — four real renders of the game
- `main.ts` — hands `game/` and `screenshots/` to `/output` with the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. Original art, names and sounds throughout.
