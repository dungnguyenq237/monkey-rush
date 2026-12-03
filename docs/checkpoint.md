# Resume checkpoint

## Approved source of truth

Ten supplied character detail sheets and one world progression board. Preserve palette, equipment and silhouette. Overview board shows outdated Jade Guardian and duplicated Lotus-like entry; individual sheet 01 Amber Dune Sentinel overrides it. Keep eleven named maps, correcting volcano's printed Map 2 to Map 3.

- Map 1 Jade Jungle: tutorial (starter Wanderer).
- Map 2 Emerald Ruins: Amber Dune Sentinel.
- Map 3 Blazing Volcano: Volcanic Raider.
- Map 4 Moonlit Lakes: Azure Nomad.
- Map 5 Gilded Forge: Golden Alchemist.
- Map 6 Spirit Grove: Spirit Warden.
- Map 7 Sky Cliffs: Wind Blade.
- Map 8 Bone Desert: Bone Hunter.
- Map 9 Mecha Canyon: Mecha Pilgrim.
- Map 10 Lotus Sanctum: Lotus Blaze.
- Map 11 Thunder Peak: Thunder Apostle and Endless Challenge.

## Implementation

Catalog, corrected progression (v1 save migration), banana pickup visual, themed placeholder landmarks and hazard shapes, WebGL textured character pass with four discrete pose states, world/warrior card art loading, bounded texture allocation, keyboard/touch controls and fallback when art pack is absent.

The local art pack contains 44 320×256 transparent WebP pose files and 11 map-card images plus a manifest. Binary upload remains blocked by the separate container/connector environments; install the provided art pack in repo root before visual review. Some effects/crop edges need manual polish; Wanderer has only one full-sized gameplay pose. The four poses per warrior are static key poses, not a full run cycle.

## Next gates

1. Add asset pack to repo and validate WebGL texture uploads in a real browser.
2. Use OpenGame Studio/MCP and relevant reference workflow; no execution claimed yet.
3. Create seamless layered painterly environment art and multi-frame movement cycles from approved designs.
4. Implement varied obstacle mechanics, power-ups (golden banana, rage, shield, magnet, super jump), sound, settings and difficulty tuning.
5. Run browser/mobile smoke, performance and gameplay tests. Release preview only after visual QA.

## Verification

Deterministic tests cover all eleven finite stages, migration, corrected unlock order, landing state and endless mode. Browser/GPU testing of the newly added sprite pass remains required.
