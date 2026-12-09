// Double-jump impulse, variable gravity, distance scale and speed ramp adapted from
// nexu-io/opengame, Lantern Hop. See licenses/OpenGame-Apache-2.0.txt.
import { disciplines, Itinerary } from './expedition.js';
import { targetFor, worlds } from './worlds.js';
import { BossEncounter } from './boss.js';
export class Run {
    constructor(seed = Date.now(), preview = null) {
        this.preview = preview;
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
        this.stage = 0;
        this.hp = 2;
        this.leg = 0;
        this.stageStart = 0;
        this.nextReady = true;
        this.exiting = false;
        this.previousStage = 0;
        this.changedAt = -10;
        this.arenaExit = -10;
        this.exitX = 144;
        this.skillAt = -20;
        this.skillReady = 0;
        this.deathAge = 0;
        this.casting = false;
        this.shieldChanged = -10;
        this.hitAt = -10;
        this.gait = 0;
        this.itemPool = [];
        this.hazardPool = [];
        this.edge = -320;
        this.segment = 0;
        this.onSound = () => { };
        this.seed = seed >>> 0;
        this.itinerary = new Itinerary(seed);
        this.stage = preview?.stage ?? 0;
        this.nextStage = preview ? this.stage : this.itinerary.draw(0);
        this.speed = 250;
        if (preview)
            this.beginBoss(preview.boss);
        else
            this.extend();
    }
    get meters() { return Math.floor(this.distance / 12); }
    get mapMeters() { return (this.distance - this.stageStart) / 12; }
    get tier() { return Math.min(8, this.leg); }
    get target() { return targetFor(this.stage); }
    get score() { return this.meters + this.fruit * 10; }
    get transformation() { return Math.min(1, Math.max(0, (this.clock - this.changedAt) / 1.25)); }
    skill() {
        if (this.outcome !== 'running' || this.clock < this.skillReady || this.boss && !this.boss.canMove)
            return;
        this.skillAt = this.clock;
        this.skillReady = this.clock + 8;
        this.casting = true;
    }
    releaseSkill() {
        const kind = disciplines[this.stage].talent;
        this.casting = false;
        this.onSound('power');
        // A well-timed offensive cast can parry one sweep; marked terrain still has to be dodged.
        if (this.boss && ['smash', 'hunt', 'bolt', 'repel', 'vault'].includes(kind))
            this.boss.parry();
        switch (kind) {
            case 'vault':
                if (this.grounded)
                    this.jump();
                break;
            case 'guard':
            case 'ward':
                this.shield = true;
                this.shieldChanged = this.clock;
                break;
            case 'glide':
                this.superJump = 3;
                if (!this.grounded)
                    this.velocity = Math.max(110, this.velocity);
                break;
            case 'magnet':
                this.magnet = 6;
                break;
            case 'dash':
                this.grace = Math.max(.62, this.grace);
                break;
            case 'bloom':
                this.magnet = 3;
                this.rage = 1.2;
                break;
            case 'smash':
                this.rage = 2.4;
                break;
            case 'hunt':
            case 'repel':
            case 'bolt': {
                const reach = kind === 'hunt' ? 170 : kind === 'repel' ? 225 : 310;
                for (const h of this.hazards)
                    if (h.x >= this.distance && h.x - this.distance < reach)
                        h.hit = true;
                this.grace = Math.max(.32, this.grace);
                break;
            }
        }
    }
    damage(reason) {
        this.hitAt = this.clock;
        this.grace = 1.2;
        if (this.shield) {
            this.shield = false;
            this.shieldChanged = this.clock;
        }
        else
            this.hp--;
        if (this.hp <= 0)
            this.lose(reason);
        else
            this.onSound('hit');
    }
    changeWorld() {
        this.previousStage = this.stage;
        this.stage = this.nextStage;
        this.stageStart = this.distance;
        this.changedAt = this.clock;
        this.leg++;
        this.nextStage = this.itinerary.draw(this.stage);
        this.miniCleared = false;
        this.exiting = false;
        this.itemPool.push(...this.items);
        this.hazardPool.push(...this.hazards);
        this.ground.length = this.items.length = this.hazards.length = 0;
        this.edge = this.distance - 320;
        this.segment = 0;
        this.extend();
        this.onSound('phase');
    }
    item(x, y, kind) {
        const i = this.itemPool.pop() ?? { x: 0, y: 0, kind: 0, taken: false };
        i.x = x;
        i.y = y;
        i.kind = kind;
        i.taken = false;
        this.items.push(i);
    }
    random() {
        this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
        return this.seed / 4294967296;
    }
    extend() {
        if (this.edge >= this.distance + 2150)
            return;
        while (this.ground.length && this.ground[0].end < this.distance - 400)
            this.ground.shift();
        while (this.hazards.length && this.hazards[0].x < this.distance - 500)
            this.hazardPool.push(this.hazards.shift());
        while (this.items.length && this.items[0].x < this.distance - 500)
            this.itemPool.push(this.items.shift());
        while (this.edge < this.distance + 2150) {
            const idx = this.segment++;
            const length = idx === 0 ? 1250 : Math.max(685 - this.tier * 14, this.speed * 2.1) + this.random() * 300;
            const end = this.edge + length;
            this.ground.push({ start: this.edge, end });
            const kinds = worlds[this.stage].hazards;
            const kind = kinds[(this.random() * kinds.length) | 0];
            const x = idx === 0 ? this.stageStart + 520 : this.edge + length * .48;
            const h = this.hazardPool.pop() ?? { x: 0, kind: 0, width: 0, hit: false };
            h.x = x;
            h.kind = kind;
            h.width = [48, 67, 48, 58, 56][kind];
            h.hit = false;
            this.hazards.push(h);
            for (let j = -2; j <= 2; j++)
                this.item(x + j * 42, 73 + (2 - Math.abs(j)) * 22, 5);
            const gap = idx === 0 && this.stage === 0 ? 62 : 87 + this.random() * (30 + this.stage * 3);
            this.item(end + gap / 2, 92, idx % 4 === 2 ? 6 : 5);
            if (idx % (2 + Math.floor(this.tier / 4)) === 0)
                this.item(x + 190, 49, 7 + ((Math.floor(idx / 2) + this.stage + 1) % 4));
            this.edge = end + gap;
        }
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
        this.boss = new BossEncounter(kind, this.stage, this.tier);
        this.boss.hp = this.hp;
        this.height = 0;
        this.velocity = 0;
        this.jumps = 0;
        this.grounded = true;
        this.hold = false;
        this.landing = 0;
        // Preserve the actual collected shield; no runner power makes a boss attack harmless.
        this.grace = 0;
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
        const oldX = boss.x;
        const struck = boss.tick(dt, this.moveAxis, this.height, !this.preview);
        if (this.grounded)
            this.gait += Math.abs(boss.x - oldX) / disciplines[this.stage].stride;
        if (boss.cue)
            this.onSound(boss.cue);
        if (struck && this.grace <= 0) {
            this.damage('Bạn đã bị ' + boss.name + ' đánh bại.');
            boss.hp = this.hp;
            if (this.hp <= 0)
                return;
        }
        if (boss.state === 'done') {
            if (this.preview) {
                this.beginBoss(this.preview.boss);
                return;
            }
            this.arenaExit = this.clock;
            this.exitX = boss.x;
            this.boss = null;
            this.grace = Math.max(this.grace, 1.2);
            if (boss.kind === 'mini')
                this.miniCleared = true;
            else {
                this.exiting = true;
                // A safe bridge extends while the destination is being decoded.
                this.ground = [{ start: this.distance - 400, end: this.distance + 2500 }];
                this.edge = this.distance + 2500;
                this.hazardPool.push(...this.hazards);
                this.hazards.length = 0;
                this.itemPool.push(...this.items);
                this.items.length = 0;
            }
        }
    }
    tick(dt) {
        if (this.outcome !== 'running') {
            this.deathAge = Math.min(.62, this.deathAge + dt);
            return;
        }
        this.clock += dt;
        if (this.casting && this.clock - this.skillAt >= .14)
            this.releaseSkill();
        if (this.boss) {
            this.grace = Math.max(0, this.grace - dt);
            this.landing = Math.max(0, this.landing - dt);
            this.tickBoss(dt, this.boss);
            return;
        }
        this.speed = Math.min(290 + this.tier * 13, this.speed + dt * (1.8 + .12 * this.tier));
        if (this.grounded)
            this.gait += this.speed * dt / disciplines[this.stage].stride;
        this.distance += this.speed * dt;
        if (this.exiting) {
            if (this.nextReady && this.clock - this.arenaExit > .7)
                this.changeWorld();
            else {
                this.edge = this.distance + 2400;
                this.ground[0].end = this.edge;
            }
        }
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
            this.damage('Bạn đã chạm chướng ngại vật.');
            if (this.hp <= 0)
                return;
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
                if (item.kind === 8) {
                    this.shield = true;
                    this.shieldChanged = this.clock;
                }
                if (item.kind === 9)
                    this.magnet = 7;
                if (item.kind === 10)
                    this.superJump = 6;
                this.onSound('power');
            }
        }
        if (this.exiting)
            return;
        if (!this.miniCleared && this.mapMeters >= this.target * .45) {
            const safe = this.grounded && this.ground.some(g => this.distance >= g.start + 45 && this.distance <= g.end - 165) && !this.hazards.some(h => !h.hit && Math.abs(h.x - this.distance) < 150);
            if (safe) {
                this.beginBoss('mini');
                return;
            }
        }
        if (this.mapMeters >= this.target && this.grounded)
            this.beginBoss(this.miniCleared ? 'main' : 'mini');
    }
}
