import { ARENA_WIDTH } from './boss.js';
const sabre = 0, quillet = 1, chakram = 2, earthWave = 3, roots = 4, lance = 5, swipe = 6, debris = 7, seal = 8;
const tau = Math.PI * 2;
// All active cores use the simulation's actual zone. Trailing feathers and dust
// are translucent, and end with the attack. Ground marks bind to the locked aim.
export function guardianSpells(b, body, size, W, floor, reduced, draw) {
    const scale = W / ARENA_WIDTH, vertical = Math.min(1, scale), main = b.kind === 'main';
    const warning = b.state === 'telegraph', active = b.state === 'active', u = Math.min(1, b.time / b.duration);
    const face = -body.flip, handX = body.x + face * size * .31, handY = floor - body.lift - size * (main ? .64 : .56);
    const spin = reduced ? 0 : b.elapsed, move = b.attack;
    const sweep = move === 'echo' || move === 'sickle' || move === 'stampede';
    const material = move === 'crown' ? lance : move === 'antler' ? roots : move === 'stampede' ? earthWave : move === 'pinion' ? quillet : move === 'echo' ? chakram : sabre;
    if (move === 'fan' || move === 'rift') {
        const fan = move === 'fan', core = fan ? 18 : 20, impact = fan ? 19 : 21;
        if (warning) {
            draw(impact, handX, handY, size * .44, size * (fan ? .38 : .20), .4 + u * .55, fan ? spin * .52 : 0);
            for (const z of b.zones(true)) {
                const x = z.x * scale, w = z.w * scale;
                draw(seal, x, floor - 4, w, 11, .65 + .35 * u, 0, 'danger');
                draw(fan ? core : impact, x, fan ? floor - (200 + 12 * Math.sin(u * Math.PI)) * vertical : floor - 5, w, fan ? 52 : 14, .45 + .48 * u);
            }
        }
        else if (active) {
            for (const z of b.zones()) {
                const x = z.x * scale, w = z.w * scale, h = z.h * vertical, y = floor - z.y * vertical;
                draw(core, x, y - h / 2, w, h);
                if (z.y < 3)
                    draw(impact, x, floor - 5, w * (fan ? 1.15 : 1.45), fan ? 20 : 15, .82);
            }
        }
        else if (b.state === 'recovery')
            draw(impact, b.target * scale, floor - 7, 130 * scale, 20, .58 * (1 - u));
        return;
    }
    if (b.state === 'phase') {
        draw(seal, body.x, floor - size * .67, size * (.6 + u * .45), size * (.6 + u * .45), Math.sin(Math.PI * u) * .74, spin * .45);
        return;
    }
    if (warning) {
        if (main) {
            const d = size * (.19 + u * .22);
            draw(seal, handX, handY, d, d, .52 + u * .39, spin * .50);
            if (move === 'stampede')
                draw(debris, body.x, floor - 5, size * .72, 18 + u * 13, .38 + u * .4);
        }
        else {
            const n = move === 'pinion' ? 3 : 1;
            for (let j = 0; j < n; j++) {
                const angle = (j - (n - 1) / 2) * .59;
                draw(material, handX + Math.sin(angle) * 21, handY - Math.cos(angle) * 12, 23 + u * 9, 32 + u * 11, .68 + u * .30, angle + face * .27);
            }
        }
        for (const z of b.zones(true)) {
            const x = z.x * scale, w = z.w * scale;
            draw(seal, x, floor - 2, w, Math.min(24, 8 + w * .1), .65 + .35 * u, 0, 'danger');
            if (sweep) {
                const y = floor - (z.y + z.h * .48) * vertical;
                if (!reduced && u > .6) {
                    const launch = (u - .6) / .4;
                    const ax = handX + (x - handX) * launch, ay = handY + (y - handY) * launch - 30 * Math.sin(Math.PI * launch);
                    draw(main ? debris : swipe, ax, ay, 42 * body.flip, 18, Math.sin(Math.PI * launch) * .85);
                }
                for (let j = 0; j < 9; j++) {
                    const k = (j + (reduced ? 0 : u * .8)) / 9;
                    draw(main ? earthWave : swipe, b.side < 0 ? (1 - k) * W : k * W, y, 20 * -b.side, 9, .26 + .24 * u);
                }
            }
            else {
                for (const edge of [-1, 1]) {
                    const ex = x + edge * w * .47;
                    draw(move === 'pinion' ? quillet : lance, ex, floor - 10, 9, 22, .70);
                }
                if (move === 'antler')
                    draw(roots, x, floor - 8, w, 15, .52);
                else
                    draw(material, x, floor - 212 * vertical - 8 * Math.sin(u * Math.PI), move === 'crown' ? 29 : 20, 49, .42 + .45 * u);
            }
        }
    }
    if (active && b.parried) {
        draw(swipe, b.x * scale, floor - 33, 70, 44, 1 - u);
        return;
    }
    if (active) {
        const burst = Math.max(0, 1 - u * 4.8);
        if (burst && !reduced)
            draw(main ? debris : swipe, handX, main ? floor - 10 : handY, size * (.45 + .5 * (1 - burst)) * body.flip, size * .26, burst);
        for (const z of b.zones()) {
            const x = z.x * scale, w = z.w * scale, h = z.h * vertical, bottom = floor - z.y * vertical, y = bottom - h * .5;
            if (move === 'crown') {
                const count = 4;
                // A single connected luminous curtain and lances at both boundaries
                // make it clear that the space between the spears is dangerous too.
                draw(seal, x, y, w, h, .38);
                for (let i = 0; i < count; i++)
                    draw(lance, x + (i / (count - 1) - .5) * (w - w * .16), y, w * .22, h, .96);
                draw(debris, x, bottom - 4, w, 15, .73);
            }
            else if (move === 'antler') {
                draw(roots, x, y, w, h);
                draw(debris, x, bottom - 4, w * 1.04, Math.min(28, h), .75);
            }
            else if (move === 'pinion') {
                if (!reduced && z.y > 2)
                    draw(swipe, x, bottom - h * .89, w * .72, h * .7, .4, -Math.PI / 2);
                draw(quillet, x, y, w, h);
                if (z.y < 2)
                    draw(swipe, x, bottom - 5, w * 1.35, 18, .69);
            }
            else {
                const direction = b.side * (move === 'echo' && u > .5 ? -1 : 1);
                if (!reduced)
                    draw(main ? debris : swipe, x - direction * w * .64, y, w * 1.32 * -direction, h * .81, .54);
                if (move === 'echo') {
                    const frame = reduced ? 0 : Math.floor(b.time * 26) % 8;
                    draw(9 + (direction < 0 ? frame : (8 - frame) % 8), x, y, w, h);
                    if (!reduced)
                        draw(swipe, x, y, w * .95, h * .88, .4, Math.sin(u * tau * 6) * .32);
                }
                else
                    draw(material, x, y, w * -direction, h, 1);
            }
        }
    }
    if (move === 'crown' && (active || warning)) {
        const x = (b.safeLane * 200 + 100) * scale;
        draw(seal, x, floor - 4, 159 * scale, 18, .94, 0, 'safe');
    }
    if (b.state === 'recovery' && !sweep) {
        const width = (move === 'antler' ? 108 : move === 'pinion' ? 88 : 180) * scale;
        if (move === 'crown') {
            for (let lane = 0; lane < 3; lane++)
                if (lane !== b.safeLane)
                    draw(debris, (lane * 200 + 100) * scale, floor - 4, width, 19, .5 * (1 - u));
        }
        else
            draw(main ? debris : swipe, b.target * scale, floor - 5, width, 16, .52 * (1 - u));
    }
}
