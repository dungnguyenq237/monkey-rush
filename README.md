# Monkey Rush

A WebGL side-scrolling runner with eleven fantasy worlds, unlockable monkey warriors, and an endless challenge.

## Playable foundation

Zero-dependency browser-native WebGL prototype. Open locally with Node.js 22+:

```sh
npm test
npm run dev
```

Open http://127.0.0.1:4173. Space, Up Arrow, touch or the Jump button jumps; Escape pauses. Complete each finite world to unlock the next world and warrior; complete world 11 to unlock endless mode. Progress saves locally.

## Implementation status

- Fixed-step simulation, deterministic obstacles, jump/collision, coins, finite/endless tracks, local progression.
- Batched native WebGL geometry; responsive canvas; keyboard/touch inputs; basic procedural animation.
- 11 world slots and 11 warrior slots. **All current character and map art is temporary engineering art.** Do not represent palette variants as the approved artwork.
- Browser playtesting, mobile device performance, final art, game feel, sound and publishing remain pending.
- No external services, tracking, or runtime dependencies.

## OpenGame reference

Use [OpenGame](https://github.com/nexu-io/opengame) as a local development and review workflow. Its public catalog describes Lantern Hop (side-view jumping), Sky Runner (mobile runner input), and its playtest/verification process. This initial implementation is independent code, not a copied template. OpenGame Studio/MCP is not installed or executed in this environment. Follow the upstream setup documentation in the next agent environment before reference-led art production and QA.

See [the checkpoint](docs/checkpoint.md) for boundaries and the next tasks.
