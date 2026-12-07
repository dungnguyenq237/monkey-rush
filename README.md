# Monkey Rush

A Vietnamese-language 2.5D WebGL side-scrolling runner. Start as Wanderer in Jade Jungle. Jade Jungle unlocks Emerald Ruins. Finishing maps 2–11 unlocks their matching warriors. Thunder Peak also unlocks endless mode. Use **Nhân vật** on the home screen to equip an unlocked runner.

## Play locally

Run `python3 -m http.server 4173` in the project root, then open `http://localhost:4173`. Compiled JavaScript, fonts and all textures ship with the repository. The game makes no third-party requests at runtime.

Tap, Space or Up jumps. Hold to gain height and press again in midair for a double jump. Press P, Escape or the pause button to pause. Progress and audio settings are saved on the device. Private browsing and cleared site data can affect saves.

## Development

Use Node 22 or later. Run `npm ci`, `npm test` and the local server above. TypeScript runs in strict mode. The test driver clears every campaign course using the same jump and simulation methods as the browser.

The renderer batches textured triangles with WebGL, caps the drawing buffer, uses a 120 Hz fixed physics step and loads stage art on demand. The DOM HUD refreshes approximately ten times per second. Hide the tab to pause the game.

## GitHub Pages

Select **Settings → Pages → Build and deployment → GitHub Actions**. A push to main or manual dispatch runs the campaign tests and deploys the static game using the Pages environment. All runtime paths are relative and support project subdirectories.

## Credits

The double jump, hold-sensitive gravity, acceleration, distance scale and audio envelope are adapted from **Lantern Hop** in [nexu-io/opengame](https://github.com/nexu-io/opengame/tree/bcc7899db43fcbfb6f79ac8f8d6b3c1ed5503e8c/templates/games/lantern-hop). This project replaces the template's Canvas renderer with WebGL, adds the world campaign, obstacles, power-ups, runner selection and local saves. The upstream Apache 2.0 license is included in `licenses/`.

The supplied progression board and ten approved character sheets are the source for the runner poses, props and map thumbnails. The hero art, Wanderer movement poses and eleven panoramic environments are generated for this game. The first unlock uses the revised Amber Dune Sentinel sheet. Fonts are Barlow Condensed and DM Sans. Their licenses are in `licenses/`.


## Jade Jungle

[Watch all six guardian attacks in the game](https://dungnguyenq237.github.io/monkey-rush/assets/jade-bosses.mp4). Each guardian has nine painted poses, with attack-specific anticipation, release and recovery.

The first expedition ends in two dodge arenas. Phi Vũ locks a target before dropping paired feathers and throws a crescent that returns. Bích Lân raises antlers, sends ground crests across the arena and closes two of three lanes in its final crown attack. Move with Left/Right or A/D, jump with Space, or use the touch buttons. Each encounter starts with two hearts and carries the collected shield. Clean dodges exhaust the guardian.

The arena effects use the warning, release, impact and afterimage timing studied in [Pixel VFX Codex](https://github.com/888wing/pixel-vfx-codex/tree/7636ee6). The sprite atlases and WebGL implementation are original to Monkey Rush.
