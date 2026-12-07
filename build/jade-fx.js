// Reusable hand-drawn silhouettes, uploaded once. All impact geometry comes from
// BossEncounter.zones(), including the travel on the return stroke.
export function effectAtlas() {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 512;
    const g = canvas.getContext('2d');
    const ink = '#17383c', jade = '#28b4aa', light = '#bcfff0', gold = '#ffcf63', white = '#fff7cb';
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
    cell(0, () => {
        path('M12 195 Q112 237 244 29 Q201 203 87 222 Q50 228 12 195Z', jade, ink, 6);
        path('M19 202 Q139 244 239 46 Q180 228 67 218Z', light);
        path('M41 189 Q132 207 202 95 Q147 208 74 205Z', gold);
    });
    cell(1, () => {
        path('M125 249 Q113 212 74 173 L88 167 L52 117 L70 117 L40 59 Q90 66 114 106 Q117 68 148 12 Q149 70 164 83 L192 52 Q204 110 170 150 L183 145 Q157 208 125 249Z', jade, ink, 5);
        path('M125 245 Q131 140 149 51 Q146 182 125 245Z', white);
        path('M127 225 L75 148 L117 181 L81 122 L124 160Z', gold);
    });
    cell(2, () => {
        path('M4 249 Q34 215 43 130 L76 179 Q114 99 106 7 Q157 55 146 133 L193 76 Q205 139 174 186 L235 150 Q217 209 251 249Z', '#28665b', ink, 5);
        path('M22 244 L52 154 L66 211 L112 40 L122 150 L79 241Z', jade);
        path('M113 19 Q134 60 131 109 L109 190Z', light);
        path('M113 245 L182 113 L165 178 L136 241Z', gold);
        path('M162 247 L222 171 L196 230Z', light);
    });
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
    cell(5, () => {
        const grad = g.createRadialGradient(128, 128, 2, 128, 128, 122);
        grad.addColorStop(0, '#fffbe0');
        grad.addColorStop(.15, '#89f7d9');
        grad.addColorStop(.45, 'rgba(48,225,191,.5)');
        grad.addColorStop(1, 'rgba(48,225,191,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
    });
    return canvas;
}
