# SQUALL LINE

A rescue flying-boat flight game over Ha Long Bay, flown on the instruments before Typhoon No. 9
makes landfall. Nine sorties, three storm fronts, one tired boat.

Entry for the make.fun competition `best-flight-game-20261219-1200`.

## Run it

The game is plain static files in `game/`: open `game/index.html` in a desktop browser (ES
modules need a server, so use `node serve.ts` and open http://localhost:8080, or any static
server pointed at `game/`). No build step, no network, no library.

## Fly it

| Key | Action |
| --- | --- |
| W A S D / arrows | pitch and roll |
| Shift / Ctrl | throttle up / down |
| G | gear |
| F | flaps |
| C | camera (cockpit / chase) |
| K | checklist |
| Space | confirm (title, board, debrief) |
| B | bingo call |
| H | chart |

Each sortie: take off from the water lane, thread the ring ladder, find the rescuees at the
pickup, and land back on the lane. Rings are graded (a pass through the middle is worth more),
the landing is graded by sink, bank and nose attitude, and the debrief prices what the pilot
did: bingo honoured or ignored, checklist discipline, engine care.

## What is here

- `game/` the game: `index.html` and ES modules in `game/src/` (no build step).
- `screenshots/` four 1024x640 frames, staged through the game's own models (`?shot=NAME`).
- `main.ts` packs `game/` and `screenshots/` into `/output` and writes `dossier.json`.
- `tools/` development only: the static server, the screenshot capture, the assert suite.
- `vendor/makefun-game.ts` the kit's dossier library.

## Check it

```
node tools/assert.ts            # 41 headless checks: instruments, ball, lamps, checklist, bingo, grades, rings, determinism
node tools/screenshot.mjs       # retake the four screenshots (headless Chrome)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the entry into out/
```

## Structure

`game/src/` is split by what each module knows: the flight model (`flightModel.js`,
`engineHealth.js`, `fuelPlanner.js`), the instruments (`instrumentPanel.js`,
`dialRenderer.js`, `cockpitView.js`, `annunciatorCascade.js`, `turnCoordinator.js`), the world
(`karstWorld.js`, `seaRenderer.js`, `skyRenderer.js`, `stormFronts.js`, `rings.js`), the sortie
(`sortieRun.js`, `missions.js`, `ringThreading.js`, `landingGrader.js`, `checklist.js`), the run
and its economy (`run.js`, `scoreLedger.js`, `refitCatalog.js`, `turnaroundEconomy.js`) and the
screens (`screens.js`, `main.js`).

Every gauge reads `readInstruments()`, which reads the model: the panel, the HUD and the debrief
cannot disagree about a number.

## License

MIT. See `LICENSE`.
