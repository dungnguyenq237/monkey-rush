# Monkey Rush

A Vietnamese-language 2.5D WebGL endless runner. Every expedition starts with Wanderer in Jade Jungle. Dodge the mini-boss and the guardian of each biome to cross into a new world and take on its warrior. The shuffled route visits all eleven worlds before repeating. Distance, fruit, hearts and shields carry through the crossing.

[Play Monkey Rush](https://dungnguyenq237.github.io/monkey-rush/) · [Gameplay video](https://dungnguyenq237.github.io/monkey-rush/assets/expedition-preview.mp4) · [Frame times and playtest results](docs/expedition-profile.md)

## Play locally

Run `python3 -m http.server 4173` in the project root, then open `http://localhost:4173`. Compiled JavaScript, fonts and all textures ship with the repository. The game makes no third-party requests at runtime.

Tap, Space or Up jumps. Hold to gain height and press again in midair for a double jump. Press P, Escape or the pause button to pause. Move with Left/Right or A/D in arenas. Press X or tap the named skill to cast. A new run starts with two hearts. Distance records, lifetime fruit and audio settings are saved on the device. Private browsing and cleared site data can affect saves.

## Development

Use Node 22 or later. Run `npm ci`, `npm test` and the local server above. TypeScript runs in strict mode. The test driver plays a seeded 30-minute expedition through real movement, collision, pickups, guardians and crossings at 120 simulation ticks per second. Append `?seed=731` to replay its world order.

The renderer batches textured triangles with WebGL, caps the drawing buffer, uses a 120 Hz fixed physics step and loads stage art on demand. The DOM HUD refreshes approximately ten times per second. Hide the tab to pause the game.

## GitHub Pages

Select **Settings → Pages → Build and deployment → GitHub Actions**. A push to main or manual dispatch runs the expedition tests and deploys the static game using the Pages environment. All runtime paths are relative and support project subdirectories.

## Credits

The double jump, hold-sensitive gravity, acceleration, distance scale and audio envelope are adapted from **Lantern Hop** in [nexu-io/opengame](https://github.com/nexu-io/opengame/tree/bcc7899db43fcbfb6f79ac8f8d6b3c1ed5503e8c/templates/games/lantern-hop). This project replaces the template's Canvas renderer with WebGL, adds streamed biomes, guardian encounters, character transformations, obstacles, power-ups and local saves. The upstream Apache 2.0 license is included in `licenses/`.

The supplied progression board and ten approved character sheets are the source for the runner poses, props and map thumbnails. The hero art, Wanderer movement poses and eleven panoramic environments are generated for this game. Emerald Ruins uses the revised Amber Dune Sentinel sheet. Fonts are Barlow Condensed and DM Sans. Their licenses are in `licenses/`.


## Jade Jungle

[Watch the expedition gameplay clip](https://dungnguyenq237.github.io/monkey-rush/assets/expedition-preview.mp4). It shows ground contact, both new Jade attacks, a world crossing and the Mecha Pilgrim in play. The [earlier six-attack reel](https://dungnguyenq237.github.io/monkey-rush/assets/jade-bosses.mp4) covers the original patterns.

Phi Vũ now leaps into a three-feather volley that locks three landing marks. Bích Lân rears up before driving two antler pillars through the floor, leaving the center open. Painted cast and impact sprites use the same timing and coordinates as the damage zones.

Jade Jungle features two dodge arenas. Phi Vũ locks a target before dropping paired feathers and throws a crescent that returns. Bích Lân raises antlers, sends ground crests across the arena and closes two of three lanes in its final crown attack. Move with Left/Right or A/D, jump with Space, or use the touch buttons. The expedition starts with two hearts. Entering an arena preserves remaining health and shield. Clean dodges exhaust the guardian.

The arena effects use the warning, release, impact and afterimage timing studied in [Pixel VFX Codex](https://github.com/888wing/pixel-vfx-codex/tree/7636ee6). The sprite atlases and WebGL implementation are original to Monkey Rush.

Interface design review followed [unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), licensed under CC BY 4.0.
