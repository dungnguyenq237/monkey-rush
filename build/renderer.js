import { backdropFragment, coverLandscape } from './biome-backdrop.js';
import { footfall } from './locomotion.js';
import { disciplines } from './expedition.js';
import { footAnchors } from './foot-anchors.js';
import { jungleAtlas, jungleLife } from './jade.js';
import { guardianMotion } from './guardian-motion.js';
import { paintCast } from './cast-sequence.js';
import { guardianSpells } from './guardian-spells.js';
import { effectAtlas } from './jade-fx.js';
import { visibleChunks, variation } from './parallax.js';
import { ARENA_WIDTH } from './boss.js';
import { asset, worlds } from './worlds.js';
const vert = `attribute vec2 p,uv;attribute vec4 tint;uniform vec2 size;varying vec2 v;varying vec4 c;void main(){gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v=uv;c=tint;}`;
const frag = `precision highp float;varying vec2 v;varying vec4 c;uniform sampler2D tex;void main(){gl_FragColor=texture2D(tex,v)*c;}`;
function program(gl, fragment = frag) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
            throw Error(gl.getShaderInfoLog(shader) || 'Shader failed');
        gl.attachShader(p, shader);
        gl.deleteShader(shader);
    }
    for (const [i, name] of ['p', 'uv', 'tint'].entries())
        gl.bindAttribLocation(p, i, name);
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
        this.bundles = new Map();
        this.ready = new Map();
        this.activeStage = -1;
        this.capturedLeg = -1;
        this.spellInk = 0;
        this.tint = [1, 1, 1];
        this.jade = false;
        this.resolution = 1;
        this.frameCount = 0;
        this.slowFrames = 0;
        this.underBudget = 0;
        this.stamp = (id, x, y, w, h, alpha, tilt = 0) => {
            this.quad(this.jungle, x - w / 2, y - h / 2, w, h, (id % 4) / 4, Math.floor(id / 4) / 2, .25, .5, 1, 1, 1, alpha, tilt);
        };
        this.width = 960;
        this.height = 540;
        this.spellStamp = (id, x, y, w, h, alpha = 1, angle = 0, ink = 'natural') => {
            if (id >= 18 && this.master) {
                const cell = [2, 3, 6, 7][id - 18];
                this.quad(this.master, x - w / 2, y - h / 2, w, h, (cell % 4) / 4, Math.floor(cell / 4) / 2, .25, .5, 1, 1, 1, alpha, 0, angle);
                return;
            }
            if (this.spellInk !== 0) {
                const tile = id === 8 || id >= 9 ? 3 : id === 1 || id === 5 ? 1 : id === 3 || id === 4 || id === 7 ? 2 : 0;
                this.quad(this.spells, x - w / 2, y - h / 2, w, h, tile / 4, 0, .25, 1, ink === 'safe' ? .48 : 1, ink === 'danger' ? .57 : 1, ink === 'danger' ? .36 : 1, alpha, 0, angle);
                return;
            }
            this.quad(this.spells, x - w / 2, y - h / 2, w, h, (id % 3) / 3, Math.floor(id / 3) / 6, 1 / 3, 1 / 6, ink === 'safe' ? .45 : 1, ink === 'danger' ? .47 : 1, ink === 'danger' ? .38 : 1, alpha, 0, angle);
        };
        this.castFrame = (row, frame, x, y, w, h, alpha, angle = 0) => {
            const f = Math.min(5, Math.max(0, frame)), first = Math.floor(f), blend = f - first;
            const [r, g, b] = this.tint;
            const draw = (col, opacity) => this.quad(this.castSheet, x - w / 2, y - h / 2, w, h, col / 6, row / 4, 1 / 6, .25, r, g, b, opacity, 0, angle);
            draw(first, alpha * (1 - blend));
            if (blend > .001)
                draw(first + 1, alpha * blend);
        };
        const gl = canvas.getContext('webgl', { alpha: false, depth: false, antialias: false, powerPreference: 'low-power' });
        if (!gl)
            throw Error('Trình duyệt chưa bật WebGL. Hãy bật tăng tốc đồ họa rồi tải lại.');
        this.gl = gl;
        this.landscapeProgram = program(gl, backdropFragment);
        this.landscapeUniforms = Object.fromEntries(['size', 'clock', 'world', 'atmosphere'].map(key => [key, gl.getUniformLocation(this.landscapeProgram, key)]));
        const p = this.spriteProgram = program(gl);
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
                image.decoding = 'async';
                image.onload = () => { try {
                    resolve(this.upload(image));
                }
                catch (error) {
                    this.cache.delete(name);
                    reject(error);
                } };
                image.onerror = () => { this.cache.delete(name); reject(Error('Không tải được ' + name)); };
                image.src = asset(name);
            });
            this.cache.set(name, job);
        }
        return this.cache.get(name);
    }
    preload(stage) {
        const cached = this.bundles.get(stage);
        if (cached)
            return cached;
        const job = this.loadBundle(stage).then(bundle => { this.ready.set(stage, bundle); return bundle; }).catch(error => {
            this.bundles.delete(stage);
            throw error;
        });
        this.bundles.set(stage, job);
        return job;
    }
    async loadBundle(stage) {
        const jade = stage === 0;
        // Shared Jade illustration sheets also supply neutral effects and player actions.
        if (!this.props) {
            ;
            [this.props, this.depth, this.court, this.sanctum, this.actions, this.jadeProps, this.castSheet] = await Promise.all(['props', 'jade-depth', 'jade-court', 'jade-sanctum', 'jade-actions', 'jade-props', 'cast-sequence'].map(n => this.load(n)));
            this.jungle ?? (this.jungle = this.upload(jungleAtlas()));
            this.fx ?? (this.fx = this.upload(effectAtlas()));
        }
        if (jade)
            this.master = await this.load('jade-master');
        const [bg, actor, stride, guardians, spells] = await Promise.all([jade ? 'jade-valley' : 'scene-' + stage, 'runner-' + stage, jade ? 'jade-stride' : 'stride-' + stage, jade ? 'jade-guardian-actions' : 'guardians-' + stage, jade ? 'jade-spells' : 'magic-' + stage].map(n => this.load(n)));
        const [scenery, combat, reactions] = jade ? [] : await Promise.all([this.load('scenery-' + stage), this.load('combat-' + stage), this.load('reactions-' + stage)]);
        // Only allocate the uncached ground texture once every fallible asset load has succeeded.
        const land = jade ? await this.load('jade-road') : this.upload(paintGround(stage));
        return { stage, bg, actor, stride, guardians, spells, land, scenery, combat, reactions };
    }
    isReady(stage) { return this.ready.has(stage); }
    activate(stage) {
        const b = this.ready.get(stage);
        if (!b)
            throw Error('World was activated before preload: ' + stage);
        this.previous = this.ready.get(this.activeStage);
        this.activeStage = stage;
        this.jade = stage === 0;
        this.bg = b.bg;
        this.actor = b.actor;
        this.land = b.land;
        this.guardians = b.guardians;
        this.spells = b.spells;
        this.stride = b.stride;
        this.scenery = b.scenery;
        this.combat = b.combat;
        this.reactions = b.reactions;
        this.spellInk = stage;
        this.tint = [1, 3, 5].map(i => parseInt(worlds[stage].color.slice(i, i + 2), 16) / 255);
    }
    releaseExcept(active, next) {
        for (const [stage, b] of this.ready) {
            if (stage === active || stage === next)
                continue;
            this.ready.delete(stage);
            this.bundles.delete(stage);
            const keys = stage === 0 ? ['jade-valley', 'runner-0', 'jade-stride', 'jade-guardian-actions', 'jade-spells', 'jade-road'] :
                ['scene-' + stage, 'runner-' + stage, 'stride-' + stage, 'guardians-' + stage, 'magic-' + stage, 'scenery-' + stage, 'combat-' + stage, 'reactions-' + stage];
            for (const key of keys)
                this.cache.delete(key);
            for (const tex of [b.bg, b.actor, b.stride, b.guardians, b.spells, b.land, b.combat, b.scenery, b.reactions])
                if (tex)
                    this.gl.deleteTexture(tex.id);
            if (this.previous === b)
                this.previous = undefined;
        }
    }
    async prepare(stage) {
        await this.preload(stage);
        this.activate(stage);
        this.previous = undefined;
        this.capturedLeg = -1;
        this.resolution = 1;
        this.resize();
    }
    trackFrame(ms) {
        if (ms <= 0 || ms > 250)
            return;
        this.frameCount++;
        if (ms > 23)
            this.slowFrames++;
        this.underBudget = ms < 18.5 ? this.underBudget + 1 : 0;
        if (this.frameCount < 60)
            return;
        const min = this.canvas.clientWidth < 500 ? .76 : .57;
        let scale = this.resolution;
        if (this.slowFrames >= 12)
            scale = Math.max(min, scale * .86);
        else if (this.underBudget >= 360) {
            scale = Math.min(1, scale + .08);
            this.underBudget = 0;
        }
        if (scale !== this.resolution) {
            this.resolution = scale;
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
        // Most parallax layers reserve two off-screen chunks on each side.
        if (!angle && (Math.max(x, x + w) + Math.abs(tilt) < 0 || Math.min(x, x + w) - Math.abs(tilt) > this.width || Math.max(y, y + h) < 0 || Math.min(y, y + h) > this.height))
            return;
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
    // The contact foot is registered per painted frame. During stance it travels
    // backward at the road speed; only the lower part of the mesh needs correction.
    plantedStride(run, runner, x, foot, size, facing, alpha) {
        const cycle = run.gait % 1, stride = disciplines[runner].stride;
        const step = footfall(cycle, stride, size), frame = step.frame;
        const contact = footAnchors[runner][frame], col = frame % 8, row = frame >> 3;
        const drop = (1 - contact[1]) * step.support - step.flight;
        const shift = (step.sole - contact[0]) * step.support;
        if (this.current !== this.stride || this.used + 720 > this.data.length) {
            this.flush();
            this.current = this.stride;
        }
        for (let iy = 0; iy < 5; iy++)
            for (let ix = 0; ix < 3; ix++)
                for (const k of corners) {
                    const u = (ix + (k & 1)) / 3, v = (iy + (k >> 1)) / 5;
                    const t = Math.max(0, Math.min(1, (v - .38) / Math.max(.2, contact[1] - .38))), weight = t * t * (3 - 2 * t);
                    const breath = (1 - weight) * Math.sin(cycle * 4 * Math.PI) * .011;
                    const px = (u - .5 + weight * shift + breath * disciplines[runner].lean) * size;
                    const d = this.data;
                    d[this.used++] = x + facing * px;
                    d[this.used++] = foot + size * (v - 1 + drop * weight + breath);
                    d[this.used++] = (col + u) / 8;
                    d[this.used++] = (row + v) / 4;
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
    drawRunner(run, runner, x, foot, reduced) {
        const size = runner === 0 ? 110 : 105;
        const facing = run.boss?.facing ?? 1;
        let alpha = run.clock - run.hitAt < .5 && Math.sin(run.clock * 32) > 0 ? .68 : 1;
        const resting = run.boss && Math.abs(run.boss.vx) < 5;
        const cast = run.clock - run.skillAt, hurt = run.clock - run.hitAt;
        const dying = run.outcome === 'lost', death = run.deathAge / .62;
        const jumpAge = run.clock - run.lastJump;
        const blendDuration = .065;
        if (!reduced && !dying && (!run.grounded && run.jumps === 1 && jumpAge < blendDuration || cast >= 0 && cast < blendDuration)) {
            const t = Math.min(jumpAge >= 0 && !run.grounded ? jumpAge : 1, cast) / blendDuration;
            this.plantedStride(run, runner, x, foot, size, facing, alpha * (1 - t));
            alpha *= Math.min(1, t);
        }
        if (dying || cast < .59 || runner !== 0 && hurt < .25) {
            const wind = cast < .14, strike = cast >= .14 && cast < .37;
            const pose = dying || hurt < .25 ? 3 : wind ? 0 : strike ? 1 : 2;
            const texture = this.combat ?? this.actions;
            const tile = this.combat ? pose : pose === 3 ? 7 : pose === 0 ? 1 : pose === 1 ? 4 : 6;
            const rotation = dying ? death * .95 : wind ? -.09 : strike ? .12 : -.035;
            const h = size * (dying ? 1 - death * .26 : wind ? .94 : 1), w = size * (wind ? 1.04 : 1);
            this.quad(texture, x - w / 2, foot - h + 2 - (dying ? Math.sin(death * Math.PI) * 14 : 0), w, h, (tile % 4 + (facing === -1 ? 1 : 0)) / 4, this.combat ? 0 : Math.floor(tile / 4) / 2, facing / 4, this.combat ? 1 : .5, 1, 1, 1, alpha, 0, reduced ? 0 : rotation * facing);
            return;
        }
        if (runner === 0 && (!run.grounded || run.landing > 0 || resting || run.clock - run.hitAt < .32)) {
            const jumpAge = run.clock - run.lastJump;
            const pose = run.clock - run.hitAt < .32 ? 7 : run.landing > .045 ? 6 : run.landing > 0 ? 1 : run.grounded ? 0 :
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
            this.plantedStride(run, runner, x, foot, size, facing, alpha);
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
        // Set the painted relief behind the silhouettes; keep the gold and ivory
        // highlights of the combatants brighter than the shrine behind them.
        this.quad(tex, x, y, w, h, 0, 0, 1, 1, b.kind === 'main' ? .57 : .69, .72, .77, blend);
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
    drawLandscape(W, H, pos, clock, reduced) {
        const gl = this.gl, uniforms = this.landscapeUniforms;
        const crop = coverLandscape(W, H, this.bg.w, this.bg.h, reduced ? 0 : pos);
        this.flush();
        gl.useProgram(this.landscapeProgram);
        gl.uniform2f(uniforms.size, W, H);
        gl.uniform1f(uniforms.clock, reduced ? 0 : clock);
        gl.uniform1f(uniforms.world, this.activeStage);
        gl.uniform3f(uniforms.atmosphere, this.tint[0], this.tint[1], this.tint[2]);
        this.quad(this.bg, 0, 0, W, H, crop.x, crop.y, crop.w, crop.h);
        this.flush();
        gl.useProgram(this.spriteProgram);
    }
    drawGuardian(b, W, floor, reduced) {
        const main = b.kind === 'main', size = Math.min(W * .43, main ? 292 : 213);
        const body = guardianMotion(b, W, size, reduced);
        const fade = b.state === 'victory' ? Math.min(1, (1 - b.time / b.duration) * 2) : b.state === 'intro' ? Math.min(1, b.time * 3) : 1;
        const shadow = size * (.76 - .3 * Math.min(.7, body.lift / size));
        this.spellStamp(8, body.x, floor - 2, shadow, shadow * .12, fade * .46);
        const col = body.pose % 3, row = Math.floor(body.pose / 3) + (main ? 3 : 0);
        const width = size * body.flip;
        if (b.stage !== 0) {
            const pose = b.state === 'victory' || b.state === 'recovery' || b.state === 'intro' ? 1 : b.state === 'active' ? 2 : b.state === 'telegraph' && b.warningProgress > .34 ? 1 : 0;
            const recoil = body.pose === 8 ? 2 : body.pose === 5 ? 1 : body.pose === 3 || body.pose === 4 && body.lift > size * .1 ? 0 : -1;
            const sheet = recoil >= 0 ? this.reactions : this.guardians;
            this.quad(sheet, body.x - width / 2, floor - size + 3 - body.lift, width, size, (recoil >= 0 ? recoil : pose) / 3, main ? .5 : 0, 1 / 3, .5, 1, 1, 1, fade, 0, body.tilt);
        }
        else if (this.master && (b.attack === 'fan' || b.attack === 'rift') && ((b.state === 'telegraph' && b.warningProgress > .45) || b.state === 'active' && b.time < b.duration * .72)) {
            const pose = b.state === 'telegraph' ? 0 : 1;
            this.quad(this.master, body.x - width / 2, floor - size + 3 - body.lift, width, size, pose / 4, main ? .5 : 0, .25, .5, 1, 1, 1, fade, 0, body.tilt);
        }
        else
            this.quad(this.guardians, body.x - width / 2, floor - size + 3 - body.lift, width, size, col / 3, row / 6, 1 / 3, 1 / 6, 1, 1, 1, fade, 0, body.tilt);
        guardianSpells(b, body, size, W, floor, reduced, this.spellStamp);
        paintCast(b, body, size, W, floor, reduced, this.castFrame);
    }
    draw(run, runner, reduced) {
        if (this.activeStage !== run.stage)
            this.activate(run.stage);
        const W = this.width, H = this.height, pos = run.distance, clock = run.clock;
        const boss = run.boss, arenaScale = W / ARENA_WIDTH;
        const entry = boss ? Math.min(1, boss.elapsed / .6) : Math.max(0, 1 - (clock - run.arenaExit) / .7);
        const mix = entry * entry * (3 - 2 * entry), track = W / H < 1 ? .69 : .775;
        const roadX = Math.min(W * .24, 238);
        const playerX = roadX + ((boss?.x ?? run.exitX) * arenaScale - roadX) * mix, floor = H * (track + (.674 - track) * mix);
        if (this.jade) {
            if (boss) {
                if (boss.state === 'intro' && boss.time < .68 && !reduced) {
                    const u = boss.time / .68;
                    this.jadeDistance(pos + 52 * (1 - (1 - u) ** 3), W, H, H * (W / H < 1 ? .69 : .775), clock, false);
                }
                this.arenaScene(boss, W, H, floor, clock, reduced);
            }
            else {
                this.jadeDistance(reduced ? 0 : pos, W, H, floor, clock, reduced);
                if (mix > 0)
                    this.quad(run.exiting ? this.sanctum : this.court, 0, 0, W, H, 0, 0, 1, 1, .64, .72, .77, mix);
            }
            if (!reduced)
                jungleLife(this.stamp, W, H, floor, pos, clock, false);
        }
        else {
            this.drawLandscape(W, H, pos, clock, reduced);
            if (this.scenery) {
                const scenery = this.scenery;
                visibleChunks(reduced ? 0 : pos, .53, 680, W, (id, x) => {
                    const h = Math.min(207, H * .34) * (1 + variation(id, run.stage) * .23);
                    this.quad(scenery, x, floor - h + 3, h, h, 0, 0, .5, 1, .91, .94, .94, .92, reduced ? 0 : Math.sin(clock * 1.4 + id) * 2);
                });
            }
        }
        const blend = run.transformation;
        if (boss && !this.jade) {
            const pedestalH = Math.max(20, H - floor);
            this.quad(this.land, 0, floor, W, pedestalH);
        }
        const left = pos - playerX;
        if (boss)
            this.drawGuardian(boss, W, floor, reduced);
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
        if (run.exiting && clock - run.arenaExit > .55 && this.capturedLeg !== run.leg) {
            this.flush();
            const gl = this.gl, w = this.canvas.width, h = this.canvas.height;
            this.gateCapture ?? (this.gateCapture = { id: gl.createTexture(), w, h });
            const tex = this.gateCapture;
            gl.bindTexture(gl.TEXTURE_2D, tex.id);
            gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, w, h, 0);
            for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
                gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
            for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
                gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
            tex.w = w;
            tex.h = h;
            this.capturedLeg = run.leg;
        }
        if (this.previous && blend < 1 && this.gateCapture) {
            this.quad(this.gateCapture, -blend * 14, 0, W + blend * 14, H, 0, 1, 1, -1, 1, 1, 1, 1 - blend);
        }
        const foot = floor - run.height * (boss ? Math.min(1, arenaScale) : 1);
        if (this.jade && run.shield) {
            this.fxStamp(3, playerX, foot - 40, 83, 89, reduced ? .48 : .42 + .12 * Math.sin(clock * 3));
        }
        if (run.shield || run.rage > 0 || run.superJump > 0 || run.magnet > 0) {
            const kind = run.shield ? 8 : run.rage > 0 ? 7 : run.magnet > 0 ? 9 : 10;
            this.prop(kind, playerX - 41, foot - 55, 22, .95);
        }
        if (run.height >= 0) {
            const shadow = 1 / (1 + run.height / 150);
            this.quad(this.jungle, playerX - 33 * shadow, floor - 4, 66 * shadow, 9, .25, .5, .25, .5, .10, .15, .12, shadow);
        }
        const skillTime = clock - run.skillAt, hitTime = clock - run.hitAt;
        const skillBeat = skillTime < .66 ? Math.sin(skillTime / .66 * Math.PI) : 0;
        const recoil = hitTime < .28 ? Math.sin(hitTime / .28 * Math.PI) : 0;
        this.drawRunner(run, runner, playerX + (skillBeat * 8 - recoil * 9) * (boss?.facing ?? 1), foot, reduced);
        if (skillTime < .68) {
            const wind = skillTime < .16, fade = wind ? skillTime / .16 : Math.max(0, 1 - (skillTime - .16) / .52);
            const facing = boss?.facing ?? 1;
            const kind = disciplines[runner].talent;
            const upright = ['guard', 'ward', 'bloom', 'magnet'].includes(kind);
            const id = upright ? 8 : kind === 'smash' || kind === 'repel' ? 3 : kind === 'bolt' || kind === 'hunt' ? 1 : 0;
            this.spellStamp(id, playerX + facing * (upright ? 0 : 30 + skillTime * 62), foot - (upright ? 44 : 36), facing * (35 + fade * 65), upright ? 92 : 42, fade, .25 * facing);
        }
        if (clock - run.shieldChanged < .4) {
            const u = (clock - run.shieldChanged) / .4;
            this.fxStamp(3, playerX, foot - 44, 85 + u * 35, 90 + u * 35, 1 - u);
        }
        if (this.previous && blend < 1) {
            const k = 1 - blend;
            this.quad(this.previous.actor, playerX - 54, foot - 107, 108, 108, .25, 0, .25, 1, 1, 1, 1, k);
            this.spellStamp(8, playerX, foot - 50, 94 + 40 * blend, 110 + 48 * blend, Math.sin(blend * Math.PI) * .92, blend * 2);
        }
        const elapsed = clock - run.lastLanding;
        if (!reduced && elapsed >= 0 && elapsed < .26) {
            const t = elapsed / .26;
            for (let i = 0; i < 6; i++) {
                const side = i % 2 === 0 ? -1 : 1;
                this.stamp(2, playerX + side * (12 + t * (19 + i * 4)), floor - 4 - Math.sin(t * Math.PI) * (9 + i * 2), 7, 4, (1 - t) * .9, side * t * 8);
            }
        }
        if (!reduced) {
            if (!this.jade)
                for (let i = 0; i < (this.resolution < .85 ? 14 : 24); i++) {
                    const x = ((i * 197.3 - pos * .72 - clock * (9 + i % 5)) % W + W) % W;
                    const y = (i * 71.4 + clock * (run.stage === 10 ? 110 : 9)) % (floor - 16);
                    const rising = run.stage === 2 || run.stage === 4 || run.stage === 8;
                    const yy = rising ? floor - y : y;
                    const gust = Math.sin(clock * .8 + i) * 9;
                    if (run.stage === 5 || run.stage === 9)
                        this.spellStamp(0, x + gust, yy, 9, 5, .52, clock + i);
                    else if (run.stage === 3 || run.stage === 6)
                        this.stamp(0, x + gust, yy, 50 + i % 4 * 11, 8, .18);
                    else
                        this.quad(this.white, x + gust, yy, run.stage === 10 ? 1.4 : 2 + i % 3, run.stage === 10 ? 13 : 3, 0, 0, 1, 1, this.tint[0], this.tint[1], this.tint[2], .55, run.stage === 10 ? -4 : 0);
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
        if (this.scenery) {
            const scenery = this.scenery;
            visibleChunks(nearTravel, 1, 895, W, (id, x) => {
                const size = Math.min(H * .23, 137);
                this.quad(scenery, x + 38, -6, size, size, .5, 0, .5, 1, .88, .91, .91, .95, reduced ? 0 : Math.sin(clock * 1.7 + id) * 4);
            });
        }
        this.flush();
    }
}
const corners = [0, 1, 2, 2, 1, 3];
