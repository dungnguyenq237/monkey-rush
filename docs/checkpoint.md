# Resume checkpoint

## Confirmed requirements

- Lightweight browser WebGL, suitable for a later mobile adaptation.
- Side-scrolling monkey obstacle runner, eleven worlds, one starter and ten unlockable characters, endless challenge.
- Preserve the ten approved character concepts and their distinct palettes/equipment. The approved images and exact map designs are not available in this checkout.

## Foundation decisions (provisional)

- Direct WebGL and browser-native modules instead of a heavy engine; no dependencies or build step. Rendering is replaceable; simulation is independent.
- Flat procedural silhouette/geometry is engineering placeholder art only. Numbered world and warrior slots deliberately avoid inventing final names, accessories, or lore.
- Keyboard and touch controls share the simulation; fixed timestep 120 Hz, bounded endless spawning, capped pixel ratio, local versioned saves.
- Completion-based unlocks: world 1 unlocks warrior 1 and world 2; world 10 unlocks warrior 10 and world 11; world 11 unlocks endless.
- OpenGame is a tooling/reference workflow, not assumed to be the production runtime.

## Remaining gates

1. Recover the original approved image assets and exact world descriptions; create an asset manifest and review each silhouette/palette/equipment against its reference.
2. Set up OpenGame locally and inspect relevant playable templates and QA guidance. Use its workflow for the art/gameplay pass; do not copy assets without checking licenses.
3. Replace procedural placeholders with optimized sprite atlases or lightweight meshes and animation states; retain simulation contract.
4. Add varied obstacle mechanics, stage-specific level design, sound, reduced-motion considerations, settings, and difficulty balancing.
5. Execute the Node test suite, browser smoke tests and real mobile WebGL performance checks; validate save behavior and accessibility.
6. Publish a static preview only after smoke tests and the art status is clear.

## Verification note

The deterministic simulation checks were executed in the implementation environment before writing the commit. Node test runner execution in a cloned checkout and real browser/GPU validation were not available there; those are still required.
