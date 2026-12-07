// Double-jump impulse, variable gravity, distance scale and speed ramp adapted from
// nexu-io/opengame, Lantern Hop. See licenses/OpenGame-Apache-2.0.txt.
import { targetFor, worlds } from './worlds.js';
import { BossEncounter } from './boss.js';
export class Run {
    constructor(stage, endless = false, seed = (stage + 1) * 3413) {
        this.stage = stage;
        this.endless = endless;
        this.boss = null;
        this.miniCleared = false;
        this.moveAxis = 0;
        this.distance = 0;
        this.height = 0;
        this.velocity = 0;
        this.jumps = 0;
        this.lastLanding = -1;
        this.lastJump = -1;
        this.hold = false;
        this.grounded = true;
        this.clock = 0;
        this.fruit = 0;
        this.shield = false;
        this.rage = 0;
        this.magnet = 0;
        this.superJump = 0;
        this.grace = 0;
        this.landing = 0;
        this.outcome = 'running';
        this.reason = '';
        this.items = [];
        this.hazards = [];
        this.ground = [];
        this.edge = -320;
        this.segment = 0;
        this.onSound = () => { };
        this.seed = seed >>> 0;
        this.speed = 250 + stage * 4;
        this.extend();
    }
    get meters() { return Math.floor(this.distance / 12); }
    get target() { return targetFor(this.stage); }
    random() {
        this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
        return this.seed / 4294967296;
    }
    extend() {
        if (this.edge >= this.distance + 2150)
            return;
        while (this.edge < this.distance + 2150) {
            const idx = this.segment++;
            const length = idx === 0 ? 1250 : 690 + this.random() * 360;
            const end = this.edge + length;
            this.ground.push({ start: this.edge, end });
            const kinds = worlds[this.stage].hazards;
            const kind = kinds[(this.random() * kinds.length) | 0];
            const x = idx === 0 ? 520 : this.edge + length * .48;
            this.hazards.push({ x, kind, width: [48, 67, 48, 58, 56][kind], hit: false });
            for (let j = -2; j <= 2; j++)
                this.items.push({ x: x + j * 42, y: 73 + (2 - Math.abs(j)) * 22, kind: 5, taken: false });
            const gap = idx === 0 && this.stage === 0 ? 62 : 87 + this.random() * (30 + this.stage * 3);
            this.items.push({ x: end + gap / 2, y: 92, kind: idx % 4 === 2 ? 6 : 5, taken: false });
            if (idx % 2 === 0)
                this.items.push({ x: x + 190, y: 49, kind: 7 + ((Math.floor(idx / 2) + this.stage + 1) % 4), taken: false });
            this.edge = end + gap;
        }
        this.ground = this.ground.filter(g => g.end > this.distance - 400);
        this.hazards = this.hazards.filter(h => h.x > this.distance - 500);
        this.items = this.items.filter(i => i.x > this.distance - 500);
    }
    jump() {
        if (this.outcome !== 'running' || this.jumps >= 2 || this.boss && !this.boss.canMove)
            return;
        this.lastJump = this.clock;
        this.velocity = this.superJump > 0 ? 548 : 455;
        this.grounded = false;
        this.jumps++;
        this.hold = true;
        this.onSound(this.jumps === 2 ? 'double' : 'jump');
    }
    lose(reason) { this.outcome = 'lost'; this.reason = reason; this.onSound('hit'); }
    beginBoss(kind) {
        this.boss = new BossEncounter(kind);
        this.height = 0;
        this.velocity = 0;
        this.jumps = 0;
        this.grounded = true;
        this.hold = false;
        this.landing = 0;
        // Preserve the actual collected shield; no runner power makes a boss attack harmless.
        this.grace = 0;
        this.rage = 0;
        this.magnet = 0;
        this.superJump = 0;
        this.onSound('phase');
    }
    tickBoss(dt, boss) {
        if (boss.canMove) {
            this.velocity -= (this.hold && this.velocity > 0 ? 1000 : 1500) * dt;
            this.height += this.velocity * dt;
            if (this.height <= 0) {
                if (!this.grounded) {
                    this.onSound('land');
                    this.landing = .1;
                    this.lastLanding = this.clock;
                }
                this.height = 0;
                this.velocity = 0;
                this.jumps = 0;
                this.grounded = true;
            }
        }
        const struck = boss.tick(dt, this.moveAxis, this.height);
        if (boss.cue)
            this.onSound(boss.cue);
        if (struck && this.grace <= 0) {
            if (this.shield)
                this.shield = false;
            else
                boss.hp--;
            this.grace = .9;
            this.onSound('hit');
            if (boss.hp <= 0) {
                this.lose('Bạn đã bị ' + boss.name + ' đánh bại.');
                return;
            }
        }
        if (boss.state === 'done') {
            if (boss.kind === 'mini') {
                this.miniCleared = true;
                this.boss = null;
                this.height = 0;
                this.velocity = 0;
                this.jumps = 0;
                this.grounded = true;
                this.hold = false;
                this.grace = 1.2;
            }
            else {
                this.outcome = 'clear';
                this.onSound('win');
            }
        }
    }
    tick(dt) {
        if (this.outcome !== 'running')
            return;
        this.clock += dt;
        if (this.boss) {
            this.grace = Math.max(0, this.grace - dt);
            this.landing = Math.max(0, this.landing - dt);
            this.tickBoss(dt, this.boss);
            return;
        }
        this.speed = Math.min(this.endless ? 438 : 365, this.speed + dt * 1.8);
        this.distance += this.speed * dt;
        this.extend();
        this.rage = Math.max(0, this.rage - dt);
        this.magnet = Math.max(0, this.magnet - dt);
        this.superJump = Math.max(0, this.superJump - dt);
        this.grace = Math.max(0, this.grace - dt);
        this.landing = Math.max(0, this.landing - dt);
        const prev = this.height;
        this.velocity -= (this.hold && this.velocity > 0 ? 1000 : 1500) * dt;
        this.height += this.velocity * dt;
        const floor = this.ground.some(g => this.distance + 9 > g.start && this.distance - 9 < g.end);
        if (floor && prev >= -.1 && this.height <= 0) {
            if (!this.grounded && this.velocity < -230) {
                this.onSound('land');
                this.landing = .1;
                this.lastLanding = this.clock;
            }
            this.height = 0;
            this.velocity = 0;
            this.jumps = 0;
            this.grounded = true;
        }
        else if (this.grounded) {
            this.grounded = false;
            this.jumps = 1;
        }
        if (this.height < -110) {
            this.lose('Bạn đã rơi xuống vực.');
            return;
        }
        for (const h of this.hazards) {
            if (h.kind === 4 && h.x - this.distance < 690)
                h.x -= dt * 45;
            if (h.hit || Math.abs(h.x - this.distance) > h.width * .39 + 9 || this.height > (h.kind === 3 ? 23 : 38) || this.height < -40)
                continue;
            h.hit = true;
            if (this.rage > 0 || this.grace > 0)
                continue;
            if (this.shield) {
                this.shield = false;
                this.grace = 1.2;
                this.onSound('hit');
            }
            else {
                this.lose('Bạn đã chạm chướng ngại vật.');
                return;
            }
        }
        for (const item of this.items) {
            if (item.taken)
                continue;
            const dx = item.x - this.distance, dy = item.y - (this.height + 42);
            if (this.magnet > 0 && item.kind <= 6 && Math.hypot(dx, dy) < 210) {
                item.x -= dx * dt * 7;
                item.y -= dy * dt * 7;
            }
            if (Math.abs(dx) > 28 || Math.abs(dy) > 42)
                continue;
            item.taken = true;
            if (item.kind <= 6) {
                this.fruit += item.kind === 6 ? 5 : 1;
                this.onSound('fruit');
            }
            else {
                if (item.kind === 7)
                    this.rage = 5;
                if (item.kind === 8)
                    this.shield = true;
                if (item.kind === 9)
                    this.magnet = 7;
                if (item.kind === 10)
                    this.superJump = 6;
                this.onSound('power');
            }
        }
        if (!this.endless && this.stage === 0) {
            if (!this.miniCleared && this.distance >= this.target * 12 * .45) {
                const safe = this.ground.some(g => this.distance >= g.start + 45 && this.distance <= g.end - 165) && !this.hazards.some(h => !h.hit && Math.abs(h.x - this.distance) < 150);
                if (safe) {
                    this.beginBoss('mini');
                    return;
                }
            }
            if (this.meters >= this.target) {
                // Preserve exact campaign distance, even if the mini boss was delayed.
                this.distance = this.target * 12;
                this.beginBoss(this.miniCleared ? 'main' : 'mini');
                return;
            }
        }
        else if (!this.endless && this.meters >= this.target) {
            this.outcome = 'clear';
            this.onSound('win');
        }
    }
}
