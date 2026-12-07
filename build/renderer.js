import { jungleAtlas, jungleLife } from './jade.js';
import { effectAtlas } from './jade-fx.js';
import { visibleChunks, variation } from './parallax.js';
import { ARENA_WIDTH } from './boss.js';
import { asset, worlds } from './worlds.js';
const vert = `attribute vec2 p,uv;attribute vec4 tint;uniform vec2 size;varying vec2 v;varying vec4 c;void main(){gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v=uv;c=tint;}`;
const frag = `precision highp float;varying vec2 v;varying vec4 c;uniform sampler2D tex;void main(){gl_FragColor=texture2D(tex,v)*c;}`;
function program(gl) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
            throw Error(gl.getShaderInfoLog(shader) || 'Shader failed');
        gl.attachShader(p, shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(p) || 'WebGL link failed');
    return p;
}
function paintGround(stage) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const g = c.getContext('2d'), w = worlds[stage];
    g.fillStyle = w.land;
    g.fillRect(0, 0, 256, 192);
    let seed = stage + 16;
    const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
    for (let row = 0; row < 5; row++) {
        for (let i = -1; i < 7; i++) {
            const x = i * 49 + (row % 2) * 24, y = 3 + row * 39;
            g.fillStyle = 'rgba(9,18,28,' + (.1 + rand() * .3) + ')';
            g.beginPath();
            g.moveTo(x, y + 6);
            g.lineTo(x + 9, y);
            g.lineTo(x + 45, y + 3);
            g.lineTo(x + 49, y + 11);
            g.lineTo(x + 42, y + 36);
            g.lineTo(x + 8, y + 40);
            g.lineTo(x, y + 29);
            g.fill();
            g.strokeStyle = 'rgba(255,227,154,.23)';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(x + 1, y + 8);
            g.lineTo(x + 9, y + 2);
            g.lineTo(x + 41, y + 4);
            g.stroke();
        }
    }
    g.fillStyle = w.trim;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(256, 0);
    for (let x = 256; x >= 0; x -= 4)
        g.lineTo(x, 4 + rand() * 6);
    g.fill();
    for (let i = 0; i < 95; i++) {
        g.fillStyle = rand() > .4 ? 'rgba(254,233,148,.55)' : 'rgba(51,64,26,.6)';
        g.fillRect(rand() * 256, rand() * 8, 2 + rand() * 8, 1.5);
    }
    const shade = g.createLinearGradient(0, 0, 0, 192);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#111f25');
    g.fillStyle = shade;
    g.fillRect(0, 0, 256, 192);
    return c;
}
export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.data = new Float32Array(8 * 6 * 340);
        this.used = 0;
        this.current = null;
        this.cache = new Map();
        this.terrain = new Map();
        this.jade = false;
        this.resolution = 1;
        this.frameCount = 0;
        this.slowFrames = 0;
        this.stamp = (id, x, y, w, h, alpha, tilt = 0) => {
            this.quad(this.jungle, x - w / 2, y - h / 2, w, h, (id % 4) / 4, Math.floor(id / 4) / 2, .25, .5, 1, 1, 1, alpha, tilt);
        };
        this.width = 960;
        this.height = 540;
        const gl = canvas.getContext('webgl', { alpha: false, depth: false, antialias: false, powerPreference: 'low-power' });
        if (!gl)
            throw Error('Trình duyệt chưa bật WebGL. Hãy bật tăng tốc đồ họa rồi tải lại.');
        this.gl = gl;
        const p = program(gl);
        gl.useProgram(p);
        this.size = gl.getUniformLocation(p, 'size');
        this.buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
        for (const [name, n, offset] of [['p', 2, 0], ['uv', 2, 8], ['tint', 4, 16]]) {
            const loc = gl.getAttribLocation(p, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, offset);
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        const c = document.createElement('canvas');
        c.width = c.height = 1;
        const g = c.getContext('2d');
        g.fillStyle = 'white';
        g.fillRect(0, 0, 1, 1);
        this.white = this.upload(c);
    }
    upload(image) {
        const gl = this.gl, id = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, id);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
            gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
        for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
        return { id, w: image.width, h: image.height };
    }
    load(name) {
        if (!this.cache.has(name)) {
            const job = new Promise((resolve, reject) => {
                const image = new Image();
                image.onload = () => resolve(this.upload(image));
                image.onerror = () => { this.cache.delete(name); reject(Error('Không tải được ' + name)); };
                image.src = asset(name);
            });
            this.cache.set(name, job);
        }
        return this.cache.get(name);
    }
    async prepare(stage, runner) {
        this.jade = stage === 0;
        this.resolution = 1;
        this.frameCount = 0;
        this.slowFrames = 0;
        if (this.jade) {
            this.jungle ?? (this.jungle = this.upload(jungleAtlas()));
            this.fx ?? (this.fx = this.upload(effectAtlas()));
            [this.guardians, this.depth, this.court, this.sanctum, this.strideSheet, this.actions, this.jadeProps] = await Promise.all(['jade-guardians', 'jade-depth', 'jade-court', 'jade-sanctum', 'jade-stride', 'jade-actions', 'jade-props'].map(name => this.load(name)));
        }
        ;
        [this.bg, this.actor, this.props] = await Promise.all([this.load(this.jade ? 'jade-valley' : 'scene-' + stage), this.load('runner-' + runner), this.load('props')]);
        if (!this.terrain.has(stage))
            this.terrain.set(stage, this.jade ? await this.load('jade-road') : this.upload(paintGround(stage)));
        this.land = this.terrain.get(stage);
        this.resize();
    }
    trackFrame(ms) {
        if (!this.jade || ms <= 0 || ms > 250)
            return;
        this.frameCount++;
        if (ms > 34)
            this.slowFrames++;
        if (this.frameCount < 30)
            return;
        if (this.slowFrames >= 6 && this.resolution > .45) {
            this.resolution = Math.max(.45, this.resolution * .77);
            this.resize();
        }
        this.slowFrames = 0;
        this.frameCount = 0;
    }
    resize() {
        const { clientWidth: w, clientHeight: h } = this.canvas;
        if (!w || !h)
            return;
        const scale = Math.min(1.6, window.devicePixelRatio || 1, (this.jade ? 1920 : 1650) / Math.max(w, h)) * this.resolution;
        this.canvas.width = Math.round(w * scale);
        this.canvas.height = Math.round(h * scale);
        this.width = Math.max(610, Math.min(1250, 540 * w / h));
        this.height = this.width * h / w;
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        this.gl.uniform2f(this.size, this.width, this.height);
    }
    flush() {
        if (!this.used || !this.current)
            return;
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.current.id);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.used));
        gl.drawArrays(gl.TRIANGLES, 0, this.used / 8);
        this.used = 0;
    }
    quad(t, x, y, w, h, u = 0, v = 0, du = 1, dv = 1, r = 1, g = 1, b = 1, a = 1, tilt = 0, angle = 0) {
        if (t !== this.current || this.used + 48 > this.data.length) {
            this.flush();
            this.current = t;
        }
        const d = this.data, cos = angle ? Math.cos(angle) : 1, sin = angle ? Math.sin(angle) : 0;
        for (const k of corners) {
            const right = k & 1, bottom = k >> 1;
            const dx = (right - .5) * w + (1 - bottom) * tilt, dy = (bottom - .5) * h;
            d[this.used++] = x + w * .5 + dx * cos - dy * sin;
            d[this.used++] = y + h * .5 + dx * sin + dy * cos;
            d[this.used++] = u + du * right;
            d[this.used++] = v + dv * bottom;
            d[this.used++] = r;
            d[this.used++] = g;
            d[this.used++] = b;
            d[this.used++] = a;
        }
    }
    // Deform a small grid anchored at the hips. Opposite sides of the stride
    // advance and recoil out of phase, while the head and gear stay readable.
    animatedStride(x, y, size, phase, alpha, facing = 1) {
        const rows = 6, cols = 6, count = rows * cols * 48;
        if (this.current !== this.actor || this.used + count > this.data.length) {
            this.flush();
            this.current = this.actor;
        }
        const swing = Math.sin(phase), lift = Math.cos(phase);
        for (let row = 0; row < rows; row++)
            for (let col = 0; col < cols; col++)
                for (const corner of corners) {
                    const u = (col + (corner & 1)) / cols, v = (row + (corner >> 1)) / rows;
                    const weight = Math.max(0, (v - .43) / .57), side = Math.tanh((u - .51) * 7);
                    const d = this.data;
                    const offset = u + .12 * weight * side * swing + .015 * (1 - v) * lift;
                    d[this.used++] = x + size * (facing === 1 ? offset : 1 - offset);
                    d[this.used++] = y + size * (v - .06 * weight * Math.max(0, side * lift));
                    d[this.used++] = .25 + u * .25;
                    d[this.used++] = v;
                    d[this.used++] = 1;
                    d[this.used++] = 1;
                    d[this.used++] = 1;
                    d[this.used++] = alpha;
                }
    }
    prop(id, x, y, size, alpha = 1, shade = 1) {
        if (this.jade && id < 12) {
            this.quad(this.jadeProps, x - size / 2, y - size, size, size, (id % 4) / 4, Math.floor(id / 4) / 3, .25, 1 / 3, shade, shade, shade, alpha);
            return;
        }
        this.quad(this.props, x - size / 2, y - size, size, size, (id % 4) / 4, Math.floor(id / 4) / 4, .25, .25, shade, shade, shade, alpha);
    }
    jadeActor(run, runner, x, foot, reduced) {
        const size = runner === 0 ? 110 : 105;
        const cycle = (run.boss?.travel ?? run.distance) / 113;
        const facing = run.boss?.facing ?? 1;
        const phase = cycle * 2 * Math.PI;
        const alpha = run.grace > 0 && Math.sin(run.clock * 38) > 0 ? .55 : 1;
        const resting = run.boss && Math.abs(run.boss.vx) < 5;
        if (runner === 0 && (!run.grounded || run.landing > 0 || resting || run.boss && run.grace > .68)) {
            const jumpAge = run.clock - run.lastJump;
            const pose = run.boss && run.grace > .68 ? 7 : run.landing > .045 ? 6 : run.landing > 0 ? 1 : run.grounded ? 0 :
                run.jumps === 2 && jumpAge < .35 ? 4 : run.velocity > 155 ? 2 : run.velocity > -115 ? 3 : 5;
            const stretch = reduced ? 1 : run.grounded ? 1 + Math.sin(run.clock * 3) * .013 : 1 + .035 * Math.min(1, Math.abs(run.velocity) / 450);
            const h = size * stretch, w = size / stretch;
            const rotate = pose === 4 && !reduced ? facing * Math.PI * 2 * Math.min(1, jumpAge / .35) : 0;
            this.quad(this.actions, x - w / 2, foot - h + 2, w, h, (pose % 4 + (facing === -1 ? 1 : 0)) / 4, Math.floor(pose / 4) / 2, facing / 4, .5, 1, 1, 1, alpha, 0, rotate);
            return;
        }
        if (run.grounded && run.landing === 0) {
            if (run.boss && Math.abs(run.boss.vx) < 5) {
                const bob = reduced ? 0 : Math.sin(run.clock * 3) * 1.5;
                this.quad(this.actor, x - size / 2, foot - size + 3 + bob, size, size, facing === 1 ? 0 : .25, 0, .25 * facing, 1, 1, 1, 1, alpha);
                return;
            }
            if (runner === 0) {
                const frame = Math.floor(cycle * 32) % 32;
                this.quad(this.strideSheet, x - size * .5, foot - size + .8 + Math.abs(Math.sin(phase)) * 2.2, size, size, (frame % 8 + (facing === -1 ? 1 : 0)) / 8, Math.floor(frame / 8) / 4, facing / 8, 1 / 4, 1, 1, 1, alpha);
            }
            else
                this.animatedStride(x - size * .5, foot - size + 2, size, reduced ? 0 : phase, alpha, facing);
            return;
        }
        const landing = run.grounded ? run.landing / .1 : 0;
        const rise = Math.max(-1, Math.min(1, run.velocity / 455));
        const stretch = reduced ? 1 : 1 + Math.abs(rise) * .08 - landing * .18;
        let angle = reduced ? 0 : -rise * .14;
        if (!reduced && run.jumps === 2) {
            const t = Math.min(1, (run.clock - run.lastJump) / .48);
            angle += Math.PI * 2 * t * t * (3 - 2 * t);
        }
        const h = size * stretch, w = size / stretch;
        this.quad(this.actor, x - w / 2, foot - h + 3, w, h, (landing > 0 ? .75 : .5) + (facing === -1 ? .25 : 0), 0, .25 * facing, 1, 1, 1, 1, alpha, 0, angle);
    }
    layer(id, x, bottom, w, h, alpha = 1, lean = 0) {
        this.quad(this.depth, x, bottom - h, w, h, (id % 3) / 3, Math.floor(id / 3) / 2, 1 / 3, .5, 1, 1, 1, alpha, lean);
    }
    jadeDistance(camera, W, H, floor, t, reduced) {
        const tile = Math.max(W * 1.55, H * this.bg.w / this.bg.h);
        visibleChunks(camera, .08, tile, W, (_, x) => {
            if (x + tile <= 0 || x >= W)
                return;
            this.quad(this.bg, x, 0, tile + .25, H);
            if (!reduced)
                for (let i = 0; i < 8; i++) {
                    const u = (t * .67 + i * .138) % 1;
                    this.stamp(4, x + tile * (.688 + .006 * Math.sin(i * 2)), H * (.504 + .07 * u), 3, H * .026, Math.sin(Math.PI * u) * .65);
                }
        });
        visibleChunks(camera, .05, 670, W, (id, x) => {
            const drift = reduced ? 0 : Math.sin(t * .13 + id) * 12;
            this.stamp(0, x + 240 + drift, H * (.13 + variation(id, 5) * .08), 520, 112, .58);
        });
        visibleChunks(camera, .21, 540, W, (id, x) => {
            const drift = reduced ? 0 : Math.sin(t * .27 + id) * 19;
            this.stamp(5, x + 200 + drift, floor * .69, 470, 32, .35);
        });
        visibleChunks(camera, .27, 680, W, (id, x) => {
            const w = 530 + variation(id, 17) * 190;
            this.layer(0, x, floor + 16, w, H * .43, .76);
        });
        visibleChunks(camera, .6, 470, W, (id, x) => {
            const arch = variation(id, 53) > .5;
            const height = Math.min(H * .61, 248) + variation(id, 109) * 85;
            this.layer(arch ? 1 : 2, x - 72, floor + 7, height * (arch ? 1.24 : 1.02), height, 1, reduced ? 0 : Math.sin(t * 1.2 + id) * (arch ? .3 : 3));
        });
    }
    overhead(camera, W, H, t, reduced) {
        visibleChunks(camera, 1.3, 484, W, (id, x) => {
            const height = Math.min(H * .33, 172), size = height * 2.4;
            this.layer(3, x - 80, height * .42, size, height, 1, reduced ? 0 : Math.sin(t * 1.4 + id) * 6);
        });
        visibleChunks(camera, 1.6, 976, W, (id, x) => {
            if (variation(id, 33) < .24)
                return;
            // Hide both cut ends beyond the viewport. Fade as the trunk passes the runner.
            const width = Math.min(145, W * .15);
            const player = Math.min(W * .24, 238);
            const fade = Math.min(1, Math.abs(x + width * .5 - player) / (width * 2));
            this.layer(4, x, H + 55, width, H + 110, .06 + .78 * fade * fade);
        });
    }
    arenaScene(b, W, H, floor, t, reduced) {
        const tex = b.kind === 'mini' ? this.court : this.sanctum;
        const h = Math.max(H, W * tex.h / tex.w), w = h * tex.w / tex.h;
        const y = floor - h * .674, x = (W - w) / 2;
        const blend = reduced || b.state !== 'intro' ? 1 : Math.min(1, b.time / .68);
        this.quad(tex, x, y, w, h, 0, 0, 1, 1, 1, 1, 1, blend);
        if (reduced || blend < .6)
            return;
        for (let i = 0; i < 10; i++) {
            const u = (t * .55 + i * .109) % 1;
            const screenX = x + w * (b.kind === 'mini' ? .532 : .516) + Math.sin(9 * i) * w * .005;
            this.stamp(4, screenX, y + h * (.40 + u * .12), 3 + 2 * u, 14, Math.sin(u * Math.PI) * .58);
        }
        for (let i = 0; i < 13; i++) {
            const u = (t * (.18 + i % 3 * .04) + i * .173) % 1;
            const xx = W * variation(i, 23) + Math.sin(t + i) * 18;
            this.fxStamp(4, xx, floor * (.97 - u * .61), 4 + u * 3, 4 + u * 3, Math.sin(u * Math.PI) * .8);
        }
    }
    fxStamp(id, x, y, w, h, alpha = 1, angle = 0) {
        this.quad(this.fx, x - w / 2, y - h / 2, w, h, (id % 3) / 3, Math.floor(id / 3) / 2, 1 / 3, .5, 1, 1, 1, alpha, 0, angle);
    }
    drawGuardian(b, W, floor, t, reduced) {
        const scale = W / ARENA_WIDTH, vertical = Math.min(1, scale);
        const main = b.kind === 'main', warning = b.state === 'telegraph', active = b.state === 'active';
        const charge = warning ? b.warningProgress : 0, u = active ? b.time / b.pattern.active : 0;
        const size = Math.min(W * .44, main ? 302 : 202);
        const fade = b.state === 'victory' ? Math.max(0, 1 - b.time / 1.35) : b.state === 'intro' ? Math.min(1, b.time * 2) : 1;
        const breath = reduced ? 0 : Math.sin(t * (main ? 2.1 : 3.1));
        const strike = reduced ? 0 : Math.sin(Math.PI * Math.min(1, u * 2));
        const cx = W * .765 - strike * size * (main ? .09 : .18), foot = floor + 4;
        const pose = warning ? 1 : active ? 2 : 0;
        const w = size * (1 + strike * .045), h = size * (1 + breath * .012 - charge * .032);
        this.fxStamp(3, cx, foot - 3, size * .92, size * .14, fade * (.42 + charge * .5));
        this.quad(this.guardians, cx - w / 2, foot - h, w, h, pose / 3, main ? .5 : 0, 1 / 3, .5, 1, 1, 1, fade, breath * 1.6);
        if (main && b.phase > 0) {
            this.fxStamp(3, cx, foot - size * .72, size * (.46 + .07 * b.phase), size * (.46 + .07 * b.phase), .52 * fade, reduced ? 0 : t * .36);
        }
        if (warning) {
            this.fxStamp(5, cx - size * .21, foot - size * .49, 35 + charge * 48, 35 + charge * 48, .35 + charge * .35);
            this.fxStamp(3, cx - size * .21, foot - size * .49, 65 - charge * 28, 65 - charge * 28, .85, reduced ? 0 : t);
        }
        const mobile = b.attack === 'echo' || b.attack === 'sickle' || b.attack === 'stampede';
        if (mobile && warning) {
            const height = b.attack === 'stampede' ? 12 : 23;
            for (let i = 0; i < 18; i++) {
                const offset = (i + (reduced ? 0 : (t * 2) % 1)) * W / 18;
                this.fxStamp(4, b.side === 1 ? offset : W - offset, floor - height, 11, 3, .55);
            }
        }
        for (const z of b.zones(warning)) {
            const cx = z.x * scale, w = z.w * scale, h = z.h * vertical, bottom = floor - z.y * vertical;
            if (warning) {
                this.fxStamp(3, cx, floor - 3, w + 3, 14, .8);
                if (!mobile) {
                    this.quad(this.white, cx - w / 2, floor - h, w, h, 0, 0, 1, 1, 1, .38, .14, .10 + .06 * charge);
                    for (const edge of [-1, 1])
                        this.quad(this.white, cx + edge * w / 2 - 1, floor - h, 2, h, 0, 0, 1, 1, 1, .74, .33, .66);
                }
                continue;
            }
            if (b.attack === 'sickle' || b.attack === 'echo') {
                const dir = b.side * (b.attack === 'echo' && u > .5 ? -1 : 1);
                for (let i = reduced ? 0 : 3; i >= 0; i--)
                    this.fxStamp(0, cx - i * dir * 8, bottom - h / 2, w * (i ? .84 : 1.1) * dir, h * (i ? .84 : 1.15), i ? .23 / i : 1);
            }
            else if (b.attack === 'pinion') {
                this.fxStamp(1, cx, bottom - h / 2, w, h);
            }
            else {
                const count = b.attack === 'crown' ? 5 : 1;
                for (let i = 0; i < count; i++) {
                    const x = cx - w / 2 + (i + .5) * w / count;
                    this.fxStamp(b.attack === 'crown' ? 1 : 2, x, bottom - h / 2, w / count + 2, h, 1);
                }
            }
            if (!reduced && z.y < 8)
                this.fxStamp(4, cx, bottom - 2, w * .93, 10 + 5 * Math.sin(t * 18), .83);
        }
        if (b.attack === 'crown' && (warning || active)) {
            const x = (b.safeLane * 200 + 100) * scale;
            this.fxStamp(3, x, floor - 3, 176 * scale, 18, .85);
        }
        if (!reduced && b.state === 'recovery') {
            const a = Math.max(0, 1 - b.time / b.pattern.recovery);
            this.fxStamp(3, b.target * scale, floor - 2, 45 + (1 - a) * 85, 8 + (1 - a) * 9, a * .55);
        }
    }
    draw(run, runner, reduced) {
        const W = this.width, H = this.height, pos = run.distance, clock = run.clock;
        const boss = run.boss, arenaScale = W / ARENA_WIDTH;
        const playerX = boss ? boss.x * arenaScale : Math.min(W * .24, 238), floor = H * (boss ? .674 : W / H < 1 ? .69 : .775);
        const scenery = [11, 11, 14, 13, 14, 13, 15, 12, 14, 13, 14][run.stage];
        if (this.jade) {
            if (boss) {
                if (boss.state === 'intro' && boss.time < .68 && !reduced) {
                    const u = boss.time / .68;
                    this.jadeDistance(pos + 52 * (1 - (1 - u) ** 3), W, H, H * (W / H < 1 ? .69 : .775), clock, false);
                }
                this.arenaScene(boss, W, H, floor, clock, reduced);
            }
            else
                this.jadeDistance(reduced ? 0 : pos, W, H, floor, clock, reduced);
            if (!reduced)
                jungleLife(this.stamp, W, H, floor, pos, clock, false);
        }
        else {
            const tileW = Math.max(W * .89, H * this.bg.w / this.bg.h);
            const shift = reduced ? 0 : pos * .115, first = Math.floor(shift / tileW);
            for (let i = first; i <= first + 2; i++)
                this.quad(this.bg, i * tileW - shift, 0, tileW + .2, H, i % 2 ? 1 : 0, 0, i % 2 ? -1 : 1);
            this.quad(this.white, 0, 0, W, H, 0, 0, 1, 1, .08, .12, .14, .1);
            // Distant landmarks, a play surface, and near-camera particles scroll independently.
            const travel = pos * .39;
            for (let i = Math.floor(travel / 470) - 1; i <= (travel + W) / 470 + 1; i++) {
                const size = 90 + Math.abs(i * 41) % 63;
                this.prop(scenery, i * 470 - travel + 114, floor - 10, size, .62, .77);
            }
        }
        const left = pos - playerX;
        if (boss)
            this.drawGuardian(boss, W, floor, clock, reduced);
        for (const ground of boss ? [] : run.ground) {
            const begin = Math.max(ground.start, left), end = Math.min(ground.end, left + W);
            if (end <= begin)
                continue;
            for (let cur = begin; cur < end - .01;) {
                const u = ((cur - ground.start) % 180) / 180;
                const width = Math.min(end - cur, Math.max(.1, (1 - u) * 180));
                this.quad(this.land, cur - left, floor, width + .1, Math.min(150, H - floor), u, 0, width / 180, 1);
                cur += width;
            }
            if (H - floor > 150)
                this.quad(this.white, begin - left, floor + 149, end - begin + 1, H - floor - 148, 0, 0, 1, 1, .065, .12, .15, 1);
        }
        for (const h of boss ? [] : run.hazards) {
            const x = h.x - left;
            if (h.hit || x < -70 || x > W + 70)
                continue;
            this.prop(h.kind, x, floor + 2, h.kind === 3 ? 58 : h.kind === 1 ? 82 : 61);
        }
        for (const it of boss ? [] : run.items) {
            const x = it.x - left;
            if (it.taken || x < -30 || x > W + 30)
                continue;
            const bob = reduced ? 0 : Math.sin(clock * 4 + it.x) * 2.5;
            this.prop(it.kind, x, floor - it.y + 14 + bob, it.kind < 7 ? 27 : 39);
        }
        const foot = floor - run.height * (boss ? Math.min(1, arenaScale) : 1);
        if (this.jade && run.shield) {
            this.fxStamp(3, playerX, foot - 40, 83, 89, reduced ? .48 : .42 + .12 * Math.sin(clock * 3));
        }
        if (run.shield || run.rage > 0 || run.superJump > 0 || run.magnet > 0) {
            const kind = run.shield ? 8 : run.rage > 0 ? 7 : run.magnet > 0 ? 9 : 10;
            this.prop(kind, playerX - 41, foot - 55, 22, .95);
        }
        const stride = Math.sin(clock * 17), air = !run.grounded;
        const frame = air ? 2 : run.landing > 0 ? 3 : runner === 0 && stride < 0 ? 0 : 1;
        const bob = reduced || air ? 0 : Math.abs(stride) * 3;
        const size = runner === 0 ? 88 : 97;
        if (this.jade) {
            if (run.height >= 0) {
                const shadow = 1 / (1 + run.height / 150);
                this.quad(this.jungle, playerX - 33 * shadow, floor - 4, 66 * shadow, 9, .25, .5, .25, .5, .10, .15, .12, shadow);
            }
            this.jadeActor(run, runner, playerX, foot, reduced);
            const elapsed = clock - run.lastLanding;
            if (!reduced && elapsed >= 0 && elapsed < .28) {
                const t = elapsed / .28;
                for (let i = 0; i < 6; i++) {
                    const side = i % 2 === 0 ? -1 : 1;
                    this.stamp(2, playerX + side * (12 + t * (19 + i * 4)), floor - 4 - Math.sin(t * Math.PI) * (9 + i * 2), 7, 4, (1 - t) * .9, side * t * 8);
                }
            }
        }
        else if (runner > 0 && !air && !reduced && run.landing <= 0)
            this.animatedStride(playerX - size * .5, foot - size + 3 - bob, size, clock * 17, run.grace > 0 && stride > 0 ? .5 : 1);
        else
            this.quad(this.actor, playerX - size * .50, foot - size + 3 - bob, size, size, frame * .25, 0, .25, 1, 1, 1, 1, run.grace > 0 && Math.sin(clock * 38) > 0 ? .5 : 1, reduced ? 0 : air ? 0 : stride * 3.2);
        if (!reduced) {
            if (!this.jade)
                for (let i = 0; i < 24; i++) {
                    const x = ((i * 197.3 - pos * .72 - clock * (9 + i % 5)) % W + W) % W;
                    const y = (i * 71.4 + clock * (run.stage === 10 ? 110 : 9)) % (floor - 16);
                    this.quad(this.white, x, y, run.stage === 10 ? 1.4 : 2 + i % 3, run.stage === 10 ? 9 : 2, 0, 0, 1, 1, 1, run.stage === 5 ? .65 : .91, .62, .4);
                }
            if (run.grounded && (!boss || Math.abs(boss.vx) > 5))
                for (let i = 0; i < 5; i++) {
                    const f = (clock * 2.6 + i * .2) % 1;
                    this.quad(this.white, playerX - 22 - f * 36, floor - 6 - Math.sin(f * Math.PI) * 9, 6 * (1 - f) + 1, 3, 0, 0, 1, 1, .91, .84, .64, (1 - f) * .48);
                }
        }
        if (this.jade && !reduced)
            jungleLife(this.stamp, W, H, floor, pos, clock, true);
        const nearTravel = reduced ? 0 : pos * 1.24;
        if (this.jade && !boss)
            this.overhead(reduced ? 0 : pos, W, H, clock, reduced);
        if (!this.jade)
            for (let i = Math.floor(nearTravel / 790) - 1; i <= (nearTravel + W) / 790 + 1; i++) {
                const size = Math.min(130, (H - floor) * .8);
                this.prop(scenery, i * 790 - nearTravel + 53, H + size * .27, size, .8, .46);
            }
        this.flush();
    }
}
const corners = [0, 1, 2, 2, 1, 3];
