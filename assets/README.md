# Reference art installation

Extract the separately prepared `monkey-rush-reference-art-pack.zip` at the repository root. It contains:

- `assets/manifest.json` (version 1, 320×256 pose frames, foot anchor at y=240)
- `assets/characters/<catalog-id>/{idle,run,jump,land}.webp`
- `assets/worlds/<world-id>.webp`

The app runs with a procedural fallback if the pack is absent. These are cropped reference-derived key poses, not final animation atlases or parallax environment layers.
