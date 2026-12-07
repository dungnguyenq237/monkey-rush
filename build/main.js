import { Run } from './game.js';
import { ATTACK_NAMES } from './boss.js';
import { Renderer } from './renderer.js';
import { persist, readSave, lastRunner } from './save.js';
import { asset, landscape, pad, worlds, targetFor } from './worlds.js';
function el(id) { const node = document.getElementById(id); if (!node)
    throw Error('Missing element ' + id); return node; }
const icon = (name) => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const save = readSave(), modal = el('modal'), arena = el('arena'), home = el('home'), field = el('field');
const panel = el('panel'), cards = el('cards'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
let stage = Math.min(10, save.cleared), run = null, renderer;
let view = 'home', raf = 0, last = 0, acc = 0, hudAt = 0;
const keys = new Set();
const touch = new Set();
function syncMovement() { if (run)
    run.moveAxis = Number(keys.has('ArrowRight') || keys.has('KeyD') || touch.has('right')) - Number(keys.has('ArrowLeft') || keys.has('KeyA') || touch.has('left')); }
function resetInput() { keys.clear(); touch.clear(); if (run) {
    run.moveAxis = 0;
    run.hold = false;
} }
let audio;
function wakeSound() {
    if (save.muted)
        return;
    try {
        audio ?? (audio = new AudioContext());
        if (audio.state === 'suspended')
            void audio.resume().catch(() => { });
    }
    catch { }
}
// Oscillator envelope adapted from OpenGame's Lantern Hop.
function tone(freq, duration, type, volume, end) {
    if (!audio || save.muted || audio.state !== 'running')
        return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(.001, t + duration);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + duration + .01);
}
const sounds = { jump: [460, .12, 'triangle', .045, 740], double: [660, .13, 'triangle', .045, 900], fruit: [760, .09, 'sine', .045, 1080], power: [420, .25, 'triangle', .055, 1250], land: [170, .04, 'sine', .02, 100], hit: [160, .24, 'triangle', .075, 44], win: [390, .45, 'sine', .065, 1200], warn: [520, .16, 'triangle', .055, 690], attack: [115, .27, 'sawtooth', .035, 55], phase: [210, .6, 'triangle', .05, 720], bossWin: [330, .7, 'sine', .06, 1320] };
function playSound(s) {
    const boss = run?.boss;
    if (s === 'attack' && boss) {
        const light = boss.kind === 'mini';
        tone(light ? 940 : 90, light ? .17 : .38, light ? 'triangle' : 'sawtooth', .045, light ? 240 : 38);
        if (boss.attack === 'crown' || boss.attack === 'echo')
            tone(light ? 1220 : 370, .48, 'sine', .035, light ? 620 : 95);
        return;
    }
    tone(...sounds[s]);
}
function setSound() { el('sound').innerHTML = icon(save.muted ? 'muted' : 'sound'); el('sound').setAttribute('aria-label', save.muted ? 'Bật âm thanh' : 'Tắt âm thanh'); }
function refresh() {
    const scene = document.querySelector('.scene');
    scene.style.backgroundImage = 'url(' + landscape(stage) + ')';
    el('placeNo').textContent = 'VÙNG ĐẤT ' + pad(stage + 1);
    el('placeName').textContent = worlds[stage].name;
    el('mapCount').textContent = (Math.min(11, save.cleared + 1)) + ' / 11 đã mở';
    cards.innerHTML = worlds.map((w, i) => `<button class="card" data-stage="${i}" aria-current="${stage === i}" aria-label="${w.name}, ${i > save.cleared ? 'đang khóa' : 'đã mở'}"><img src="${asset('map-' + i)}" alt="" loading="lazy"><span class="card-top">${icon(i > save.cleared ? 'lock' : 'flag')}</span><span class="card-label"><small>MAP ${pad(i + 1)}</small><b>${w.name}</b></span></button>`).join('');
    el('endless').hidden = save.cleared < 11;
    setSound();
}
function close() { if (modal.open)
    modal.close(); }
function show(label, title, content, buttons, canClose = true) {
    panel.innerHTML = `${canClose ? '<button class="round close" data-act="close" aria-label="Đóng">' + icon('close') + '</button>' : ''}<div class="eyebrow"><i></i>${label}</div><h2 id="dialogTitle">${title}</h2>${content}${buttons ? '<div class="actions">' + buttons + '</div>' : ''}`;
    if (!modal.open)
        modal.showModal();
    panel.querySelector('.primary, .chosen, .close')?.focus({ preventScroll: true });
}
const btn = (act, label, primary = false) => `<button class="${primary ? 'primary' : 'secondary'}" data-act="${act}">${label}</button>`;
function mapDetail(i) {
    const w = worlds[i], locked = i > save.cleared;
    show('VÙNG ĐẤT ' + pad(i + 1) + ' / 11', w.name, `<img class="map-preview" alt="" src="${landscape(i)}"><p>${w.clue}</p><p><b>${targetFor(i)} m</b> · ${w.weather} · ${w.runner}</p>${locked ? '<p>Hoàn thành ' + worlds[i - 1].name + ' để mở vùng đất này.</p>' : ''}`, locked ? btn('close', 'Đã hiểu') : btn('start-' + i, 'Chạy map này', true));
}
function roster() {
    show('BỘ SƯU TẬP', 'Nhân vật', `<p>Đang chọn <b>${worlds[save.selected].runner}</b> · ${lastRunner(save.cleared) + 1}/11 nhân vật</p><div class="portrait-list">${worlds.map((w, i) => `<button class="portrait ${save.selected === i ? 'chosen' : ''}" data-runner="${i}" ${i > lastRunner(save.cleared) ? 'disabled' : ''} aria-pressed="${save.selected === i}"><img src="${asset('face-' + i)}" alt="" loading="lazy"><strong>${w.runner}</strong><small>${i > lastRunner(save.cleared) ? 'Thắng map ' + pad(i + 1) : i === save.selected ? 'Đang chọn' : 'Chọn nhân vật'}</small></button>`).join('')}</div>`, '');
}
function help() {
    const names = ['Chuối', 'Chuối vàng ×5', 'Cuồng nộ', 'Khiên một lần', 'Nam châm', 'Siêu nhảy'];
    show('HƯỚNG DẪN', 'Cách chơi', `<ul><li>Chạm màn hình, <kbd>Space</kbd> hoặc <kbd>↑</kbd> để nhảy. Giữ để nhảy cao hơn.</li><li>Nhấn thêm một lần trên không để nhảy đôi. Nhấn <kbd>P</kbd> hoặc <kbd>Esc</kbd> để tạm dừng.</li><li>Trong Jade Jungle, né đòn của hai boss bằng ←/→ (hoặc A/D) và Space. Bạn có 2 máu và giữ khiên đã nhặt. Né thành công mới làm boss mất sức.</li><li>Về đích để mở map và nhân vật tiếp theo. Hoàn thành Thunder Peak để chạy vô tận.</li></ul><div class="help-props">${names.map((n, i) => '<span><i style="background-position:' + ((i + 5) % 4) * 100 / 3 + '% ' + Math.floor((i + 5) / 4) * 100 / 3 + '%"></i>' + n + '</span>').join('')}</div>`, btn('close', 'Đã hiểu', true));
}
function menu() {
    close();
    cancelAnimationFrame(raf);
    resetInput();
    view = 'home';
    if (run?.outcome === 'clear')
        stage = Math.min(10, stage + 1);
    run = null;
    home.hidden = false;
    arena.hidden = true;
    refresh();
    el('play').focus({ preventScroll: true });
}
async function start(which, endless = false) {
    if (view === 'loading' || which > save.cleared || endless && save.cleared < 11)
        return;
    close();
    wakeSound();
    view = 'loading';
    stage = which;
    home.hidden = true;
    arena.hidden = false;
    el('tutorial').hidden = false;
    el('tutorial').textContent = 'Đang tải đường chạy…';
    try {
        renderer ?? (renderer = new Renderer(field));
        await renderer.prepare(stage, save.selected);
        run = new Run(stage, endless, endless ? (Date.now() >>> 0) : undefined);
        run.onSound = playSound;
        el('hudMap').textContent = (endless ? 'VÔ TẬN' : 'MAP ' + pad(stage + 1)) + ' · ' + worlds[stage].name;
        el('tutorial').innerHTML = 'Chạm hoặc giữ <kbd>Space</kbd> để nhảy · Nhấn lần hai để nhảy đôi';
        renderer.draw(run, save.selected, reduced.matches);
        hud();
        resume();
        if (document.hidden)
            pause();
    }
    catch (e) {
        view = 'result';
        show('ĐỒ HỌA', 'Chưa thể mở đường chạy', '<p id="errorMsg"></p>', btn('retry', 'Thử lại', true) + btn('home', 'Về hành trình'), false);
        el('errorMsg').textContent = e instanceof Error ? e.message : 'Hãy thử tải lại trang.';
    }
}
function resume() { if (!run)
    return; close(); view = 'run'; last = 0; acc = 0; resetInput(); field.focus({ preventScroll: true }); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
function pause() {
    if (view !== 'run' || !run)
        return;
    view = 'paused';
    resetInput();
    cancelAnimationFrame(raf);
    show('MAP ' + pad(stage + 1), 'Tạm dừng', `<p>${worlds[stage].name} · ${run.meters} m</p>`, btn('resume', 'Tiếp tục', true) + btn('home', 'Về hành trình'), false);
}
function finish(r) {
    view = 'result';
    resetInput();
    const clear = r.outcome === 'clear', first = clear && save.cleared === stage;
    save.fruit += r.fruit;
    if (r.endless)
        save.endlessBest = Math.max(save.endlessBest, r.meters);
    else
        save.best[stage] = Math.max(save.best[stage], r.meters);
    if (first)
        save.cleared = stage + 1;
    persist(save);
    const message = first ? (stage < 10 ? 'Đã mở ' + worlds[stage + 1].name + (stage > 0 ? ' và nhân vật ' + worlds[stage].runner : '') + '.' : 'Bạn đã mở Thunder Apostle và chế độ chạy vô tận.') : (clear ? 'Bạn đã đến cổng đích.' : r.reason);
    const next = clear ? (stage < 10 ? btn('start-' + (stage + 1), 'Đến ' + worlds[stage + 1].name, true) : btn('endless', 'Chạy vô tận', true)) : btn('retry', 'Chạy lại', true);
    show(worlds[stage].name, clear ? 'Hoàn thành vùng đất!' : 'Kết thúc lượt chạy', `<p>${message}</p><div class="summary"><div><small>Quãng đường</small><b>${r.meters} m</b></div><div><small>Chuối</small><b>+${r.fruit}</b></div><div><small>Kỷ lục</small><b>${r.endless ? save.endlessBest : save.best[stage]} m</b></div></div>`, next + btn('home', 'Về hành trình'), false);
}
function hud() {
    if (!run)
        return;
    el('hudDistance').textContent = run.meters + ' m' + (run.endless ? '' : ' / ' + run.target + ' m');
    el('fruitCount').textContent = String(run.fruit);
    el('hudPower').textContent = [run.shield ? 'Khiên' : '', run.rage > 0 ? 'Cuồng nộ ' + Math.ceil(run.rage) + 's' : '', run.magnet > 0 ? 'Nam châm ' + Math.ceil(run.magnet) + 's' : '', run.superJump > 0 ? 'Siêu nhảy ' + Math.ceil(run.superJump) + 's' : ''].filter(Boolean).join(' · ');
    el('meterFill').style.width = (run.endless ? 0 : Math.min(100, run.meters / run.target * 100)) + '%';
    const boss = run.boss;
    el('bossHud').hidden = !boss;
    el('bossControls').hidden = !boss;
    if (boss) {
        el('bossName').textContent = (boss.kind === 'mini' ? 'MINI BOSS' : 'BOSS · ' + (boss.phase + 1) + '/' + boss.phaseCount) + ' · ' + boss.name;
        el('bossHealth').style.width = (100 * (1 - boss.progressRatio)) + '%';
        el('bossLives').textContent = '♥'.repeat(Math.max(0, boss.hp)) + '♡'.repeat(2 - Math.max(0, boss.hp)) + (run.shield ? '  ◈ Khiên' : '');
        el('bossStatus').textContent = boss.state === 'intro' ? 'Chuẩn bị!' : boss.state === 'phase' ? 'GIAI ĐOẠN ' + (boss.phase + 1) : boss.state === 'victory' || boss.state === 'done' ? 'CHIẾN THẮNG' : boss.state === 'telegraph' || boss.state === 'active' ? ATTACK_NAMES[boss.attack] : boss.hit ? 'Thử lại đòn này' : 'Né thành công!';
    }
    el('tutorial').hidden = !!boss || run.clock > 5;
}
function frame(now) {
    if (view !== 'run' || !run || !renderer)
        return;
    if (last)
        renderer.trackFrame(now - last);
    const dt = last ? Math.min((now - last) / 1000, .09) : 0;
    last = now;
    acc += dt;
    while (acc >= 1 / 120) {
        run.tick(1 / 120);
        acc -= 1 / 120;
    }
    renderer.draw(run, save.selected, reduced.matches);
    if (now - hudAt > 95) {
        hud();
        hudAt = now;
    }
    if (run.outcome !== 'running') {
        hud();
        finish(run);
        return;
    }
    raf = requestAnimationFrame(frame);
}
el('help').onclick = help;
el('runnersNav').onclick = roster;
el('atlasNav').onclick = () => el('atlas').scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' });
el('sound').onclick = () => { save.muted = !save.muted; persist(save); setSound(); if (!save.muted) {
    wakeSound();
    playSound('fruit');
} };
el('play').onclick = () => void start(stage);
el('endless').onclick = () => void start(10, true);
el('prev').onclick = () => cards.scrollBy({ left: -cards.clientWidth * .76, behavior: reduced.matches ? 'instant' : 'smooth' });
el('next').onclick = () => cards.scrollBy({ left: cards.clientWidth * .76, behavior: reduced.matches ? 'instant' : 'smooth' });
cards.onclick = e => { const b = e.target.closest('[data-stage]'); if (b)
    mapDetail(Number(b.dataset.stage)); };
el('pause').onclick = pause;
panel.onclick = e => {
    const b = e.target.closest('button');
    if (!b)
        return;
    if (b.dataset.runner !== undefined) {
        const i = Number(b.dataset.runner);
        if (i <= lastRunner(save.cleared)) {
            save.selected = i;
            persist(save);
            roster();
        }
        return;
    }
    const a = b.dataset.act;
    if (a === 'close')
        close();
    else if (a === 'resume')
        resume();
    else if (a === 'home')
        menu();
    else if (a === 'retry')
        void start(stage, run?.endless);
    else if (a === 'endless')
        void start(10, true);
    else if (a?.startsWith('start-'))
        void start(Number(a.slice(6)));
};
modal.addEventListener('cancel', e => { if (view === 'paused') {
    e.preventDefault();
    resume();
}
else if (view !== 'home')
    e.preventDefault(); });
field.addEventListener('pointerdown', e => { if (view === 'run' && e.isPrimary && e.button === 0) {
    e.preventDefault();
    field.setPointerCapture(e.pointerId);
    run?.jump();
} });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    field.addEventListener(ev, () => { if (run)
        run.hold = false; });
const moveKeys = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD']);
for (const button of Array.from(el('bossControls').querySelectorAll('button'))) {
    const action = button.dataset.move;
    button.addEventListener('pointerdown', e => { if (view !== 'run' || !run?.boss)
        return; e.preventDefault(); button.setPointerCapture(e.pointerId); if (action === 'jump')
        run.jump();
    else {
        touch.add(action);
        syncMovement();
    } });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
        button.addEventListener(event, () => { touch.delete(action); if (run && action === 'jump')
            run.hold = false; syncMovement(); });
}
document.addEventListener('keydown', e => {
    if (view === 'run' && moveKeys.has(e.code)) {
        e.preventDefault();
        keys.add(e.code);
        syncMovement();
    }
    if (view === 'run' && (e.code === 'Space' || e.code === 'ArrowUp')) {
        e.preventDefault();
        if (!e.repeat)
            run?.jump();
    }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && view === 'run') {
        e.preventDefault();
        pause();
    }
    else if (e.code === 'KeyP' && view === 'paused' && !e.repeat) {
        e.preventDefault();
        resume();
    }
});
document.addEventListener('keyup', e => { if (moveKeys.has(e.code)) {
    keys.delete(e.code);
    syncMovement();
} if (run && (e.code === 'Space' || e.code === 'ArrowUp'))
    run.hold = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden)
    pause(); });
window.addEventListener('blur', pause);
window.addEventListener('resize', () => { if (!arena.hidden && renderer && run) {
    renderer.resize();
    renderer.draw(run, save.selected, reduced.matches);
} });
field.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); renderer = undefined; view = 'result'; show('ĐỒ HỌA', 'WebGL bị gián đoạn', '<p>Chờ trình duyệt khôi phục đồ họa, sau đó chạy lại map.</p>', btn('home', 'Về hành trình', true), false); });
refresh();
