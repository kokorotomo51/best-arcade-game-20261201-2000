# Lanternkeep

[![Make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/kokorotomo51/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/kokorotomo51/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty. You are the keeper of a lantern in a dark arena. Shades march in from the edges to put the light out. Steer the keeper, pulse to break them, and hold the light — a shade broken close to the lantern is worth five times one broken far away.

## How to play

- **Move:** WASD or the arrow keys. The keeper answers in the same frame.
- **Pulse:** Space or a mouse click. A pulse blooms out from the keeper and breaks every shade it touches, then needs a short recharge — the ring around the keeper shows when the next one is ready.
- **Lives:** the lantern holds three flames, shown in the top-right corner. A shade that reaches the lantern costs one. Three breaches and the light goes out.
- **Waves:** each wave sends more shades, faster, in new patterns — straight marches, bending arcs, walls, and spirals. Clear a wave for a bonus.
- **Risk pays:** breaking a shade near the lantern scores far more than breaking one at the edge, and breaking several with one pulse adds a bonus for each extra shade.
- **Pause:** P or Esc. Leaving the tab pauses the game.
- **Sound:** M mutes and unmutes the procedural blips.
- **Restart:** instant — Space or a click on the game-over screen starts a new run at once.

## Design notes

The game is one rule with a risk decision inside it. Shades march on the
lantern from the edges in four patterns — straight marches, bending arcs,
walls that arrive as one line, and spirals — and each wave mixes them, sends
more, and packs them tighter. The pulse is the only weapon, it recharges in
under a second, and the score pays five times as much for a break beside the
lantern as for one at the edge, so the winning line is to stand close to the
danger and break several shades with one pulse. The keeper may not enter the
ring around the lantern, so the lantern itself is never a hiding place.

Everything runs on a fixed 1/60 s step, and the wave director deals from a
seeded random source: the same seed deals the same waves, which is how the
screenshots in `screenshots/` are staged from the game's own code rather
than drawn by hand.

## Run it

No build step, no network, no libraries: static files under `game/`, played
in a desktop browser.

```sh
node serve.ts
# open http://localhost:8080
```

The entry point is `main.ts` (Node 22, standard library only): it copies
`game/` and `screenshots/` to `/output` and writes `/output/dossier.json`
with the vendored make.fun library.

## Layout

- `game/index.html` — the page and its canvas.
- `game/src/config.js` — every tuning number and colour.
- `game/src/random.js` — the seeded random source behind the waves.
- `game/src/input.js` — keyboard and mouse, read as edges.
- `game/src/keeper.js` — the keeper's movement and pulse.
- `game/src/shades.js` — the shades, their four approaches, breaks and breaches.
- `game/src/waves.js` — the wave director: counts, speeds, patterns.
- `game/src/particles.js` — sparks, shockwave rings, floating score texts.
- `game/src/audio.js` — procedural sound, no audio files.
- `game/src/render.js` — everything the eye sees: arena, HUD, screens.
- `game/src/game.js` — the session: the rules that tie the parts together.
- `game/src/shots.js` — the staged screenshot scenes and the headless self-test.
- `game/src/main.js` — boot, the fixed-step loop, and the four screens.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — real renders of the game's own code, the first by name the cover.

## License

MIT — see [LICENSE](LICENSE).
