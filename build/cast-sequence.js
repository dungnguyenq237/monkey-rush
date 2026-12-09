import { ARENA_WIDTH } from './boss.js';
const family = { sickle: 0, echo: 0, pinion: 1, fan: 1, stampede: 2, antler: 2, rift: 2, crown: 3 };
const unit = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => x * x * (3 - 2 * x);
export function paintCast(b, body, size, width, floor, reduced, paint) {
    if (b.state !== 'telegraph' && b.state !== 'active' && b.state !== 'recovery')
        return;
    const attack = b.attack, row = family[attack], sx = width / ARENA_WIDTH, sy = Math.min(1, sx);
    const u = unit(b.time / b.duration), sweep = attack === 'echo' || attack === 'sickle' || attack === 'stampede';
    const handX = body.x - body.flip * size * .31, handY = floor - body.lift - size * (b.kind === 'main' ? .64 : .56);
    if (b.state === 'telegraph') {
        const wind = unit(u / .73), launch = ease(unit((u - .73) / .27));
        const sizeAtHand = size * (.22 + .34 * wind);
        paint(row, wind * 1.65, handX, handY, sizeAtHand, sizeAtHand, (1 - launch) * wind);
        if (launch > 0) {
            for (const z of b.zonesAt(0)) {
                const endX = z.x * sx, endY = floor - (z.y + z.h * .5) * sy;
                const x = handX + (endX - handX) * launch, y = handY + (endY - handY) * launch;
                const w = sizeAtHand + (z.w * sx - sizeAtHand) * launch, h = sizeAtHand + (Math.max(7, z.h * sy) - sizeAtHand) * launch;
                paint(row, 1.65 + .35 * launch, x, y - (reduced ? 0 : Math.sin(launch * Math.PI) * 30), w, h, launch);
            }
        }
        return;
    }
    if (b.parried) {
        const age = b.state === 'active' ? b.time - b.parryTime : b.pattern.active - b.parryTime + b.time;
        const t = unit(age / .43), z = b.zonesAt(b.parryTime / b.pattern.active)[0];
        if (t < 1)
            paint(3, 4 + t, z.x * sx, floor - (z.y + z.h * .5) * sy, 82 + 38 * t, 72 + 22 * t, 1 - t);
        return;
    }
    const active = b.state === 'active', t = active ? u : 1;
    const zones = b.zonesAt(t);
    for (const [i, z] of zones.entries()) {
        const x = z.x * sx, bottom = floor - z.y * sy, w = z.w * sx, h = Math.max(7, z.h * sy);
        const y = bottom - h * .5;
        const birth = unit(t * 6), frame = 2 + ease(birth);
        if (active) {
            // Samples come from the same path as the live core, including the boomerang reversal.
            if (!reduced && sweep && birth > .12) {
                for (const lag of [.095, .048]) {
                    const prior = b.zonesAt(t - lag)[i], fade = lag > .05 ? .22 : .39;
                    paint(row, 2.45, prior.x * sx, floor - (prior.y + prior.h * .5) * sy, w, h, fade * birth);
                }
            }
            const oscillation = reduced ? 0 : Math.sin(b.time * 13 + i) * .10;
            paint(row, frame + oscillation, x, y, w * (1.09 + oscillation * .3), h * 1.10, 1);
            // Each feather lands on its own beat. The safe lane never gets an impact.
            if (!sweep) {
                const contact = attack === 'fan' ? (1 + i * .24) / 2 : attack === 'pinion' ? (1 + i * (.24 + .035 * (b.stage % 3))) / 1.8 : attack === 'crown' ? 1 / 2.8 : .14;
                const age = (t - contact) * b.duration;
                if (age >= 0) {
                    const impact = unit(age / .38);
                    paint(row, 3.2 + impact * .9, x, floor - h * .13, w * (.88 + .28 * impact), Math.min(72, h * .55 + 18), .92 - impact * .32);
                }
            }
        }
        else {
            // Keep an outgoing wake visible at the edge after a sweep leaves the arena.
            const end = sweep ? b.zonesAt(.946 + .054 * ease(u))[i] : z;
            const fade = 1 - ease(u);
            const ex = end.x * sx, ey = sweep ? floor - (end.y + end.h * .5) * sy : y;
            paint(row, 3 + Math.min(1, u * 5) + ease(u), ex, ey, w * (1.1 + .24 * u), h * (1.1 - .37 * u), fade);
            if (!sweep)
                paint(row, 4 + u, x, floor - h * .13, w * (1.16 + .32 * u), Math.min(72, h * .55 + 18) * (1 - .29 * u), .60 * fade);
        }
    }
}
