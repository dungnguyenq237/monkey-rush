# Expedition playtest and frame times

Measured on December 8, 2026 with seed `731`. Chromium 158.0.8127.0 ran headless on an AMD EPYC 7763 host with ANGLE Vulkan SwiftShader. The desktop viewport was 960 × 540. The emulated touch viewport was 390 × 844. Both used device pixel ratio 1. Hardware GPU, iOS Safari and physical Android measurements are still open.

## Frame pacing

| Profile | Wall time | Average FPS | 1% low FPS | Frames over 33.34 ms | Frames over 50 ms | Longest frame |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Prior Jade build, desktop | 40.0 s | 59.98 | 57.18 | 0 | 0 | 33.3 ms |
| Expedition, desktop (isolated) | 100.1 s | 59.96 | 55.84 | 2 | 1 | 66.7 ms |
| Expedition, desktop (overlapping browser tests) | 100.2 s | 58.68 | 25.01 | 61 | 5 | 100.0 ms |
| Expedition, touch | 85.1 s | 59.81 | 45.24 | 4 | 1 | 100.0 ms |
| Expedition, touch with 22× simulation load | 105.3 s | 51.69 | 9.59 | 287 | 111 | 183.3 ms |
| Expedition, desktop with 21× simulation load | 100.2 s | 57.17 | 15.20 | 101 | 38 | 133.4 ms |

The comparison build was `1481fff`. Its 40-second sample covers Jade only. The isolated desktop measurement ran after the stress and retry tests exited. The overlapping measurement includes contention with those tests. The touch measurements and the interrupted desktop run used the expedition introduced in `c2a3a18`. The desktop frame-time sample uses the release with movement during guardian defeat and deferred terrain allocation on streaming retries. The accelerated runs stress streaming and simulation. Normal play advances physics in 1/120 s steps at real time.

The harness began sampling after the first playable half-second. Average FPS divides the frame count by total elapsed frame time. The 1% low is the reciprocal of the mean interval among the slowest 1% of animation frames. Adaptive drawing-buffer resolution was enabled. Time spent on the title screen and the initial download is excluded.

## Continuous play and memory

- Desktop completed 1 world crossings and 729 m. It was still running with 2 hearts at the last sample.
- Sampled JS heap ranged from 3.65 to 5.36 MiB. The separate, longer desktop run ended when the execution environment restarted. Its last retained sample was at 1,208 game seconds, 18 crossings and 10,998 m with 2 hearts. Frame-time percentiles for that interrupted run were unavailable.
- Desktop had at most 29 live WebGL textures at five-second sample points. Peak estimated level-zero texture storage was 60.49 MiB. This counts texture dimensions at four bytes per pixel. Driver caches and transient decode buffers are outside this estimate.
- The accelerated touch run covered 38.4 simulation minutes, 35 crossings and all 11 biomes. The release desktop stress run covered 35.0 simulation minutes and 32 crossings. All completed browser profiles ended without page errors or failed resource responses.
- With one destination texture deliberately returning HTTP 503, the old renderer uploaded one extra terrain texture per failed request. The fixed renderer made zero terrain uploads during four failed requests, kept moving across the bridge and entered Mecha Canyon with both hearts when the asset became available.
- A separate 64-seed simulation played 12 minutes per seed at 120 Hz. Its input driver survived 640 crossings. Keyboard and touch checks exercised jump, arena movement, skill activation and pause/resume through the title-screen Play button.

[Memory and progression samples, including minute checkpoints from the interrupted run](expedition-frame-samples.csv)

## Ground contact

The gait clock advances with world travel or actual arena travel. The animation registers a sole from each painted frame and releases the contact at toe-off. Across 6,402 sampled stance positions for the eleven runners, the rendered mesh calculation placed the registered sole within 0.20 logical pixels of the road. The largest horizontal movement of a registered sole during one stance was 1.76 logical pixels. These are projected-mesh measurements. The gameplay clip shows the resulting silhouettes, secondary motion and transitions.

[Watch the gameplay capture](https://dungnguyenq237.github.io/monkey-rush/assets/expedition-preview.mp4)

## Reproduce

Run `npm ci && npm test` from the repository root. The deterministic test suite includes a thirty-minute expedition. For browser measurements, install Python Playwright and set `CHROMIUM` to a Chromium executable.

```sh
python tools/check_stream_retry.py
python tools/profile.py --seconds 100 --out desktop.json
python tools/profile.py --seconds 1800 --out long-desktop.json
python tools/profile.py --seconds 85 --mobile --out mobile.json
python tools/profile.py --seconds 105 --rate 22 --mobile --out mobile-stress.json
python tools/profile.py --seconds 100 --rate 21 --out desktop-stress.json
```
