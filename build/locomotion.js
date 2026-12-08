// One cycle is two steps. The stance sole sweeps backward at exactly the
// horizontal velocity of the runner. After toe-off the other foot swings free.
export function footfall(gait, stride, size) {
    const phase = gait - Math.floor(gait), step = phase * 2 % 1;
    const release = Math.min(1, Math.max(0, (step - .58) / .28));
    const lift = release * release * (3 - 2 * release);
    return {
        frame: Math.floor(phase * 32), support: 1 - lift,
        sole: .5 + (.25 - .5 * step) * stride / size,
        flight: Math.sin(Math.PI * Math.max(0, (step - .58) / .42)) * .025
    };
}
