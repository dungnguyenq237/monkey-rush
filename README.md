# Monkey Rush

A lightweight WebGL side-scrolling runner with eleven fantasy worlds, one starter monkey, ten unlockable warriors and an endless challenge.

## Run

Node.js 22+:

```sh
npm test
npm run dev
```

Open http://127.0.0.1:4173. Space, Up Arrow, touch or Jump jumps; Escape pauses. Clear Jade Jungle to unlock Emerald Ruins; clear Maps 2–11 to unlock the ten approved warriors. Map 11 also unlocks endless mode. Versioned progress saves locally.

## Reference art

The ten supplied character sheets and a world progression board define the approved direction. `src/catalog.mjs` records names, recognizable gear and map order. Amber Dune Sentinel supersedes outdated Jade Guardian. Emerald Ruins remains Map 2; duplicated/misnumbered overview entries are corrected by the individual sheets and eleven map cards.

The separately generated reference art pack contains 44 pose WebPs (41 distinct source poses, Wanderer repeats one), 11 world-card crops and a manifest. Extract it at the repository root so `assets/manifest.json`, `assets/characters/<slug>/<pose>.webp`, and `assets/worlds/<slug>.webp` exist. It is not included in this commit because the available GitHub connector cannot transfer local binary files directly. The runtime checks the manifest and uses a textured WebGL pass when installed; otherwise it clearly shows a procedural fallback. These are reference-derived key poses, not final sprite cycles. Map landmarks are procedural silhouettes, not final painted layers.

## Remaining gates

Multi-frame animations, complete Wanderer poses, production parallax art, distinct hazard mechanics (including pits and moving hazards), power-ups, audio, balance, browser/mobile testing, OpenGame tooling/playtest and release.

[OpenGame](https://github.com/nexu-io/opengame) is the requested reference/tooling workflow; the Studio/MCP setup still needs to be executed in a compatible local agent environment. See [checkpoint](docs/checkpoint.md).
