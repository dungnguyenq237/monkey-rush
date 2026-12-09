import { disciplines, techniques } from './expedition.js';
// Fixed-step, deterministic dodge encounters. Geometry is shared with the renderer.
export const ARENA_WIDTH = 600;
export const PLAYER_RADIUS = 13;
export const PLAYER_BODY = 53;
export const BOSS_NAMES = { mini: 'Phi Vũ • Đao vương', main: 'Bích Lân • Sơn chủ' };
export const ATTACK_NAMES = {
    fan: 'Tam vũ · thoát khỏi ba vệt lông', rift: 'Song giác · đứng giữa hai khe nứt',
    sickle: 'Liêm vũ · nhảy qua lưỡi đao', pinion: 'Lông xuyên đá · rời dấu ấn',
    echo: 'Hồi nhận · nhảy cả lượt về', stampede: 'Địa triều · nhảy qua sừng đá',
    antler: 'Sừng trồi · tránh vệt nứt', crown: 'Thiên miện · tìm cổng ngọc'
};
const sickle = { attack: 'sickle', warning: .95, active: 1.65, recovery: .52 };
const echo = { attack: 'echo', warning: 1.15, active: 3.3, recovery: .65 };
const pinion = { attack: 'pinion', warning: 1, active: .82, recovery: .6 };
const stampede = { attack: 'stampede', warning: 1.05, active: 1.7, recovery: .63 };
const antler = { attack: 'antler', warning: 1.05, active: .86, recovery: .65 };
const crown = { attack: 'crown', warning: 1.6, active: 1.05, recovery: .75 };
const MINI = [[sickle, pinion, echo, pinion]];
const MAIN = [[stampede, antler], [crown, antler, stampede], [crown, stampede, antler, crown]];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export class BossEncounter {
    constructor(kind, stage = 0, tier = 0) {
        this.kind = kind;
        this.stage = stage;
        this.state = 'intro';
        this.time = 0;
        this.elapsed = 0;
        this.hp = 2;
        this.x = 144;
        this.vx = 0;
        this.facing = 1;
        this.travel = 0;
        this.phase = 0;
        this.progress = 0;
        this.completed = 0;
        this.attempt = 0;
        this.target = 144;
        this.safeLane = 1;
        this.side = 1;
        this.parryTime = 0;
        this.parried = false;
        this.hit = false;
        this.cue = null;
        const style = disciplines[stage];
        this.name = stage === 0 ? BOSS_NAMES[kind] : style[kind];
        const base = (kind === 'mini' ? MINI : MAIN).map(p => [...p]);
        if (stage === 0) {
            if (kind === 'mini')
                base[0].push({ attack: 'fan', warning: 1.25, active: 1.18, recovery: .7 });
            else
                base[1].push({ attack: 'rift', warning: 1.2, active: 1.13, recovery: .72 });
        }
        this.phases = base.map((sequence, phase) => {
            const offset = (stage + phase * tier) % sequence.length;
            return sequence.map((_, i) => {
                const p = sequence[(offset + i) % sequence.length];
                return { ...p, warning: Math.max(p.attack === 'crown' ? 1.25 : .72, p.warning - tier * .025), recovery: Math.max(.42, p.recovery - tier * .018) };
            });
        });
        this.total = this.phases.reduce((sum, p) => sum + p.length, 0);
    }
    get pattern() { return this.phases[this.phase][Math.min(this.progress, this.phases[this.phase].length - 1)]; }
    get attack() { return this.pattern.attack; }
    get instruction() {
        if (this.attack === 'fan' || this.attack === 'rift')
            return ATTACK_NAMES[this.attack];
        const i = { sickle: 0, pinion: 1, echo: 2, stampede: 3, antler: 4, crown: 5 }[this.attack];
        return techniques[this.stage][i] + ' · ' + ATTACK_NAMES[this.attack].split(' · ')[1];
    }
    get phaseCount() { return this.phases.length; }
    get progressRatio() { return this.completed / this.total; }
    get canMove() { return this.state !== 'done'; }
    get warningProgress() { return clamp(this.time / this.pattern.warning, 0, 1); }
    get duration() { return this.state === 'intro' ? 1.45 : this.state === 'phase' ? 1.25 : this.state === 'victory' ? 1.35 : this.state === 'telegraph' ? this.pattern.warning : this.state === 'active' ? this.pattern.active : this.pattern.recovery; }
    begin() {
        this.target = this.x;
        const lane = Math.min(2, Math.floor(this.x / 200));
        // Select a reachable neighbouring lane; never mark all lanes dangerous.
        this.safeLane = lane === 0 ? 1 : lane === 2 ? 1 : this.attempt % 2 === 0 ? 0 : 2;
        this.side = this.attempt % 2 === 0 ? -1 : 1;
        this.hit = false;
        this.parried = false;
        this.state = 'telegraph';
        this.time = 0;
        this.cue = 'warn';
    }
    // x is the center; y is the lower edge, measured upward from ground.
    zones(warning = false) {
        if (this.state !== (warning ? 'telegraph' : 'active'))
            return [];
        return this.zonesAt(warning ? 0 : this.time / this.pattern.active, warning);
    }
    zonesAt(progress, warning = false) {
        const u = clamp(progress, 0, 1);
        switch (this.attack) {
            case 'fan':
                return [-62, 0, 62].map((offset, i) => ({
                    x: clamp(this.target + offset, 20, 580), y: warning ? 0 : 260 * (1 - Math.min(1, Math.max(0, u * 2 - i * .24)) ** 2),
                    w: 34, h: warning ? 215 : 70
                }));
            case 'rift':
                return [-88, 88].map(offset => ({
                    x: this.target + offset, y: 0, w: 66, h: warning ? 154 : 154 * Math.min(1, u * 4 + .025)
                }));
            case 'pinion': {
                const left = Math.max(32, this.target - (24 + this.stage % 4 * 4)), right = Math.min(568, this.target + (24 + this.stage % 4 * 4));
                // Two feathers drop into the locked mark, a beat apart.
                return [left, right].map((x, i) => ({ x, y: warning ? 0 : 260 * (1 - Math.min(1, Math.max(0, u * 1.8 - i * (.24 + .035 * (this.stage % 3)))) ** 2), w: 36, h: warning ? 210 : 78 }));
            }
            case 'antler':
                return [{ x: this.target, y: 0, w: 108, h: warning ? 166 : 166 * Math.min(1, u * 5 + .04) }];
            case 'crown':
                return [0, 1, 2].filter(i => i !== this.safeLane).map(i => ({
                    x: 100 + i * 200, y: warning ? 0 : 225 * (1 - Math.min(1, u * 2.8) ** 2), w: 200, h: 220
                }));
            case 'sickle':
            case 'echo':
            case 'stampede': {
                const back = this.attack === 'echo' && u > .5;
                const travel = this.attack === 'echo' ? (back ? 2 - 2 * u : 2 * u) : u;
                const x = this.side === 1 ? -32 + 664 * travel : 632 - 664 * travel;
                const y = this.attack === 'stampede' ? 0 : 5 + (13 + this.stage % 3 * 3) * Math.sin(Math.PI * travel);
                // Fast feather and lightning casts curve slightly, with the same telegraphed bounds.
                return [{ x: warning ? (this.side === 1 ? 25 : 575) : x, y, w: this.attack === 'stampede' ? 56 : 45, h: this.attack === 'stampede' ? 34 : 25 }];
            }
        }
    }
    parry() {
        if (this.state !== 'active' || this.hit || this.parried || !['sickle', 'echo', 'stampede'].includes(this.attack))
            return;
        const z = this.zones()[0];
        if (z && Math.abs(z.x - this.x) < 85) {
            this.parried = true;
            this.parryTime = this.time;
            this.cue = 'phase';
        }
    }
    tick(dt, axis, feet, detectHits = true) {
        if (this.state === 'done')
            return false;
        this.elapsed += dt;
        this.time += dt;
        this.cue = null;
        const old = this.x;
        const input = this.canMove ? clamp(axis, -1, 1) : 0;
        const target = input * 260;
        const rate = input === 0 ? 2200 : 1700;
        this.vx += clamp(target - this.vx, -rate * dt, rate * dt);
        if (Math.abs(this.vx) > 8)
            this.facing = this.vx > 0 ? 1 : -1;
        this.x = clamp(this.x + this.vx * dt, PLAYER_RADIUS + 5, ARENA_WIDTH - PLAYER_RADIUS - 5);
        if (this.x === PLAYER_RADIUS + 5 || this.x === ARENA_WIDTH - PLAYER_RADIUS - 5)
            this.vx = 0;
        this.travel += Math.abs(this.x - old);
        let struck = false;
        if (detectHits && this.state === 'active' && !this.hit && !this.parried) {
            for (const z of this.zones()) {
                if (Math.abs(this.x - z.x) < z.w / 2 + PLAYER_RADIUS && feet < z.y + z.h && feet + PLAYER_BODY > z.y) {
                    this.hit = true;
                    struck = true;
                    break;
                }
            }
        }
        if (this.time + 1e-9 < this.duration)
            return struck;
        this.time = 0;
        switch (this.state) {
            case 'intro':
            case 'phase':
                this.begin();
                break;
            case 'telegraph':
                this.state = 'active';
                this.cue = 'attack';
                break;
            case 'active':
                if (!this.hit)
                    this.completed++;
                this.state = 'recovery';
                break;
            case 'recovery':
                if (!this.hit)
                    this.progress++;
                this.attempt++;
                if (this.progress < this.phases[this.phase].length)
                    this.begin();
                else if (this.phase + 1 < this.phases.length) {
                    this.phase++;
                    this.progress = 0;
                    this.state = 'phase';
                    this.cue = 'phase';
                }
                else {
                    this.state = 'victory';
                    this.cue = 'bossWin';
                }
                break;
            case 'victory':
                this.state = 'done';
                break;
        }
        return struck;
    }
}
