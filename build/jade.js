// One small atlas for all moving scenery. Coordinates within each cell are 0–128.
export function jungleAtlas() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const g = canvas.getContext('2d');
    function cell(id, paint) {
        g.save();
        g.translate(id % 4 * 128, Math.floor(id / 4) * 128);
        g.beginPath();
        g.rect(0, 0, 128, 128);
        g.clip();
        paint();
        g.restore();
    }
    function leaf(x, y, length, width, angle, light, dark) {
        g.save();
        g.translate(x, y);
        g.rotate(angle);
        g.fillStyle = light;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(width, -length * .47, 0, -length);
        g.quadraticCurveTo(-width, -length * .39, 0, 0);
        g.fill();
        g.fillStyle = dark;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -length);
        g.quadraticCurveTo(-width, -length * .39, 0, 0);
        g.fill();
        g.restore();
    }
    cell(0, () => {
        for (let frond = 0; frond < 7; frond++) {
            const a = (frond - 3) * .37, length = 104 - Math.abs(frond - 3) * 14;
            g.save();
            g.translate(64, 127);
            g.rotate(a);
            g.strokeStyle = '#648043';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(0, -length * .65, 8, -length);
            g.stroke();
            for (let j = 1; j < 11; j++) {
                const u = j / 11, h = length * u, b = 4 + Math.sin(u * Math.PI) * 19;
                for (const side of [-1, 1])
                    leaf(8 * u * u, -h, b, 5.5, side * (.98 - u * .4), '#537e42', '#234d3e');
            }
            g.restore();
        }
    });
    cell(1, () => {
        g.strokeStyle = '#394f2c';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(61, -2);
        g.bezierCurveTo(79, 35, 38, 72, 66, 127);
        g.stroke();
        for (let i = 0; i < 10; i++) {
            const y = i * 12, x = 61 + Math.sin(i * .64) * 7;
            leaf(x, y, 25 - i * .85, 8, i % 2 ? 2.15 : -2.28, '#719849', '#325e3e');
        }
    });
    cell(2, () => leaf(44, 108, 95, 27, .44, '#d6ba57', '#88973d'));
    cell(3, () => {
        for (const side of [-1, 1]) {
            g.save();
            g.translate(64, 63);
            g.scale(side, 1);
            g.fillStyle = '#253d40';
            g.beginPath();
            g.moveTo(0, 0);
            g.bezierCurveTo(12, -37, 53, -61, 50, -24);
            g.quadraticCurveTo(46, -3, 25, 5);
            g.bezierCurveTo(55, 23, 24, 47, 8, 17);
            g.fill();
            leaf(5, 0, 49, 19, .82, '#41c6ad', '#248682');
            g.fillStyle = '#f0cf74';
            g.fillRect(31, -28, 6, 4);
            g.restore();
        }
    });
    cell(4, () => { const fade = g.createLinearGradient(0, 0, 0, 128); fade.addColorStop(0, 'transparent'); fade.addColorStop(.6, '#d8ffff'); fade.addColorStop(1, 'transparent'); g.fillStyle = fade; g.beginPath(); g.moveTo(46, 0); g.quadraticCurveTo(64, 45, 51, 128); g.quadraticCurveTo(107, 68, 70, 0); g.fill(); });
    cell(5, () => { const fog = g.createRadialGradient(64, 64, 0, 64, 64, 63); fog.addColorStop(0, 'rgba(227,255,237,.8)'); fog.addColorStop(.3, 'rgba(207,248,230,.5)'); fog.addColorStop(1, 'transparent'); g.fillStyle = fog; g.fillRect(0, 0, 128, 128); });
    cell(6, () => { g.strokeStyle = '#e2fff4'; g.lineWidth = 4; g.beginPath(); g.ellipse(64, 64, 58, 39, 0, .08, Math.PI * 1.86); g.stroke(); });
    cell(7, () => { g.strokeStyle = '#273c38'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(5, 36); g.quadraticCurveTo(34, 30, 64, 82); g.quadraticCurveTo(92, 31, 123, 34); g.stroke(); });
    return canvas;
}
const wrap = (value, span) => ((value % span) + span) % span;
export function waterfalls(stamp, x, w, h, mirror, time) {
    const at = (u) => x + (mirror ? 1 - u : u) * w;
    for (const [top, base, topY, baseY, width] of [[.952, .858, .23, .69, .037], [.665, .648, .538, .60, .016]]) {
        for (let i = 0; i < 16; i++) {
            const t = wrap(time * (.43 + (i % 4) * .055) + i * .619, 1);
            const u = top + (base - top) * t * t + Math.sin(i * 7.84) * width * .5;
            stamp(4, at(u), h * (topY + (baseY - topY) * t), w * .005, h * (baseY - topY) * .19, Math.sin(t * Math.PI) * .72);
        }
        for (let i = 0; i < 5; i++) {
            const t = wrap(time * .54 + i * .2, 1);
            stamp(5, at(base + (i - 2) * width * .28), h * (baseY - .032 * t), w * width * (.6 + t), h * .048 * (.6 + t), Math.sin(Math.PI * t) * .68);
        }
        const wave = wrap(time * .64, 1);
        stamp(6, at(base), h * (baseY + .025), w * width * (1 + wave), h * .012 * (.3 + wave), .48 * (1 - wave));
    }
}
export function jungleLife(stamp, w, h, floor, distance, t, front) {
    if (front) {
        for (let i = -1; i <= Math.ceil(w / 310); i++) {
            const x = i * 310 - wrap(distance * 1.15, 310);
            stamp(0, x, h - 33, 145, 108, .95, Math.sin(t * 2.1 + i) * 8);
        }
        for (let i = 0; i < 10; i++) {
            const y = wrap(t * (18 + i % 4) + i * 91, floor + 30), x = wrap(i * 173 + t * 19 - distance * .77 + Math.sin(t * 1.5 + i) * 22, w + 70) - 35;
            stamp(2, x, y, 5 + Math.abs(Math.cos(t * 3 + i)) * 10, 10, .76, Math.sin(t * 2 + i) * 9);
        }
        return;
    }
    for (let i = -1; i <= Math.ceil(w / 270); i++) {
        const x = i * 270 - wrap(distance * .48, 270);
        stamp(1, x, 25, 59, 118, .92, Math.sin(t * 1.3 + i) * 11);
    }
    for (let i = 0; i < 5; i++) {
        const phase = t * 5 + i, x = wrap(w * .64 + i * 23 + t * 24 - distance * .13, w + 120) - 60;
        stamp(7, x, h * .30 + Math.sin(t + i) * 6 + (i % 3) * 7, 18, 5 + Math.sin(phase) * 5, .8);
    }
    for (let i = 0; i < 4; i++) {
        const x = wrap(i * 347 - distance * .57 + t * 17, w + 120) - 60;
        stamp(3, x, floor - 85 - 34 * Math.sin(t * 1.65 + i * 2), 8 + Math.abs(Math.sin(t * 15 + i)) * 15, 19, .95);
    }
}
