const moves = {
    fan: {
        wind: [[0, 0, 0, 0, 0], [.34, 1, -.06, 0, -.06], [.65, 3, .01, .22, -.12], [1, 3, .12, .53, -.3]],
        strike: [[0, 4, .12, .53, -.3], [.32, 4, .29, .45, .22], [.7, 5, .34, 0, .11], [1, 0, .12, 0, 0]]
    },
    rift: {
        wind: [[0, 0, 0, 0, 0], [.45, 6, -.04, .02, -.05], [.78, 3, -.08, .12, -.13], [1, 7, -.13, .21, -.16]],
        strike: [[0, 7, -.13, .21, -.16], [.2, 5, .12, 0, .12], [.64, 5, .16, 0, .08], [1, 0, .06, 0, 0]]
    },
    sickle: {
        wind: [[0, 0, 0, 0, 0], [.38, 1, -.04, 0, -.04], [1, 6, -.09, 0, -.10]],
        strike: [[0, 2, 0, 0, 0], [.12, 2, .23, .08, .11], [.36, 5, .27, 0, .06], [.67, 6, .10, 0, -.03], [1, 0, 0, 0, 0]]
    },
    pinion: {
        wind: [[0, 0, 0, 0, 0], [.28, 5, -.04, 0, .07], [.7, 3, .02, .23, -.12], [1, 3, .08, .40, -.05]],
        strike: [[0, 4, .08, .40, 0], [.19, 4, .17, .45, .09], [.43, 4, .22, .28, .14], [.73, 5, .28, 0, .06], [1, 5, .1, 0, 0]]
    },
    echo: {
        wind: [[0, 0, 0, 0, 0], [.36, 1, 0, 0, .04], [.72, 6, -.08, .02, -.12], [1, 6, -.14, .03, -.23]],
        strike: [[0, 7, 0, .03, 0], [.13, 7, .26, .13, .19], [.31, 5, .20, 0, .05], [.49, 6, .04, 0, -.08], [.57, 2, .12, .06, .15], [.77, 1, .03, 0, 0], [.94, 6, -.08, 0, -.11], [1, 1, 0, 0, 0]]
    },
    stampede: {
        wind: [[0, 0, 0, 0, 0], [.38, 1, -.05, .025, -.05], [.7, 5, -.02, 0, .03], [1, 1, -.12, 0, -.09]],
        strike: [[0, 2, 0, .02, 0], [.20, 2, .26, .11, .08], [.35, 5, .32, 0, .06], [.54, 2, .34, .08, .03], [.71, 5, .22, 0, .04], [1, 0, 0, 0, 0]]
    },
    antler: {
        wind: [[0, 0, 0, 0, 0], [.39, 1, -.05, 0, .01], [.77, 3, .04, 0, .06], [1, 3, .13, 0, .12]],
        strike: [[0, 4, .13, 0, .04], [.17, 4, .22, .11, -.11], [.45, 7, .12, .15, -.04], [.73, 5, .09, 0, .05], [1, 0, 0, 0, 0]]
    },
    crown: {
        wind: [[0, 0, 0, 0, 0], [.32, 6, -.02, 0, -.02], [.67, 7, -.05, .06, -.08], [1, 7, -.07, .13, -.12]],
        strike: [[0, 7, -.07, .13, -.12], [.22, 4, .08, .07, 0], [.38, 5, .18, 0, .10], [.64, 6, .05, 0, -.03], [1, 0, 0, 0, 0]]
    }
};
const smooth = (t) => t * t * (3 - 2 * t);
function sample(keys, u) {
    let i = 0;
    while (i + 1 < keys.length && u >= keys[i + 1][0])
        i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    const t = smooth(Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0] || 1))));
    return { pose: a[1], reach: a[2] + (b[2] - a[2]) * t, lift: a[3] + (b[3] - a[3]) * t, tilt: a[4] + (b[4] - a[4]) * t };
}
const arrival = [[0, 3, -.5, .45, -.15], [.38, 4, -.15, .14, .12], [.58, 5, .04, 0, .09], [.83, 1, 0, 0, 0], [1, 0, 0, 0, 0]];
const arrivalMain = [[0, 2, -.48, .16, -.10], [.48, 5, .06, 0, .07], [.74, 6, .02, 0, -.04], [1, 0, 0, 0, 0]];
const phase = [[0, 1, 0, 0, 0], [.3, 6, -.04, 0, -.08], [.59, 7, -.06, .11, -.1], [.9, 5, .03, 0, .06], [1, 0, 0, 0, 0]];
const defeat = [[0, 0, 0, 0, 0], [.18, 1, -.05, 0, -.11], [.48, 8, -.13, 0, .06], [1, 8, -.13, 0, .10]];
export function guardianMotion(b, W, size, reduced) {
    const u = Math.min(1, b.time / b.duration), main = b.kind === 'main';
    let side = b.state === 'intro' ? -1 : b.side;
    let anchor = side < 0 ? .79 : .21;
    const move = moves[b.attack];
    let sequence;
    switch (b.state) {
        case 'intro':
            sequence = main ? arrivalMain : arrival;
            break;
        case 'telegraph':
            sequence = move.wind;
            break;
        case 'active':
            sequence = move.strike;
            break;
        case 'phase':
            sequence = phase;
            side = b.attempt % 2 === 0 ? -1 : 1;
            anchor = side < 0 ? .79 : .21;
            break;
        case 'victory':
        case 'done': return { x: W * anchor - side * .13 * size, lift: 0, tilt: reduced ? 0 : -side * .10, pose: 8, flip: -side };
        case 'recovery': {
            // The last clean dodge leads into a kneel; earlier attacks reposition
            // during their harmless recovery, before the next warning locks in.
            const last = b.completed === b.total;
            if (last) {
                sequence = defeat;
                break;
            }
            const step = smooth(Math.max(0, Math.min(1, (u - .12) / .80)));
            anchor += (1 - 2 * anchor) * step;
            const arc = Math.sin(step * Math.PI);
            const pose = u < .12 ? move.strike[move.strike.length - 1][1] : u < .30 ? 1 : u < .73 ? (main ? 2 : 3) : u < .91 ? 5 : 0;
            return { x: W * anchor, lift: reduced ? 0 : arc * size * (main ? .10 : .42), tilt: reduced ? 0 : side * arc * .10, pose, flip: u > .76 ? side : -side };
        }
    }
    const p = sample(sequence, u);
    const breath = reduced ? 0 : Math.sin(b.elapsed * (main ? 2.7 : 4.1)) * 1.2;
    return { x: W * anchor + side * p.reach * size * (reduced ? .3 : 1), lift: (reduced ? 0 : p.lift * size) + breath, tilt: reduced ? 0 : -side * p.tilt, pose: p.pose, flip: -side };
}
