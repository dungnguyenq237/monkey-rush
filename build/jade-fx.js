// Ambient glints and the player shield share this small canvas texture.
export function effectAtlas() {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 512;
    const g = canvas.getContext('2d');
    const jade = '#28b4aa', light = '#bcfff0', gold = '#ffcf63', white = '#fff7cb';
    function cell(id, paint) {
        g.save();
        g.translate(id % 3 * 256, Math.floor(id / 3) * 256);
        paint();
        g.restore();
    }
    function path(shape, fill, edge, line = 4) {
        const p = new Path2D(shape);
        g.fillStyle = fill;
        g.fill(p);
        if (edge) {
            g.strokeStyle = edge;
            g.lineWidth = line;
            g.lineJoin = 'round';
            g.stroke(p);
        }
    }
    cell(3, () => {
        for (const [r, color, lw] of [[107, jade, 7], [91, gold, 3], [69, light, 3]]) {
            g.strokeStyle = color;
            g.lineWidth = lw;
            g.beginPath();
            g.arc(128, 128, r, 0, Math.PI * 2);
            g.stroke();
        }
        for (let i = 0; i < 12; i++) {
            g.save();
            g.translate(128, 128);
            g.rotate(i * Math.PI / 6);
            path('M0 -117 L6 -99 L0 -89 L-6 -99Z', i % 3 ? light : gold);
            g.restore();
        }
    });
    cell(4, () => {
        path('M127 8 L139 105 L219 54 L155 119 L250 128 L151 138 L192 204 L137 152 L126 247 L117 149 L51 200 L102 138 L4 129 L105 118 L56 65 L118 107Z', white);
    });
    return canvas;
}
