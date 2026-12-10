import { readPreview } from './preview.js';
import { Run } from './game.js';
import { disciplines } from './expedition.js';
import { Renderer } from './renderer.js';
import { persist, readSave } from './save.js';
import { asset, landscape, worlds } from './worlds.js';
function el(id) { const node = document.getElementById(id); if (!node)
    throw Error('Missing element ' + id); return node; }
const icon = (name) => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const save = readSave(), modal = el('modal'), arena = el('arena'), home = el('home'), field = el('field');
const panel = el('panel'), cards = el('cards'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
let stage = 0, run = null, renderer;
let view = 'home', raf = 0, last = 0, acc = 0, hudAt = 0;
const preview = readPreview(location.search);
const previewTools = el('previewTools');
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
        tone((light ? 940 : 90) * disciplines[run.stage].pitch, light ? .17 : .38, light ? 'triangle' : 'sawtooth', .045, light ? 240 : 38);
        if (boss.attack === 'crown' || boss.attack === 'echo')
            tone(light ? 1220 : 370, .48, 'sine', .035, light ? 620 : 95);
        return;
    }
    const pitch = disciplines[run?.stage ?? 0].pitch;
    if (s === 'phase' || s === 'bossWin' || s === 'power') {
        const [freq, duration, type, volume, end] = sounds[s];
        tone(freq * pitch, duration, type, volume, end * pitch);
        if (s === 'phase')
            tone(155 * pitch, .74, 'sine', .025, 208 * pitch);
    }
    else
        tone(...sounds[s]);
}
function setSound() { el('sound').innerHTML = icon(save.muted ? 'muted' : 'sound'); el('sound').setAttribute('aria-label', save.muted ? 'Bật âm thanh' : 'Tắt âm thanh'); }
function refresh() {
    const scene = document.querySelector('.scene');
    scene.style.backgroundImage = 'url(' + landscape(stage) + ')';
    el('placeName').textContent = worlds[stage].name;
    el('mapCount').textContent = 'Kỷ lục ' + save.endlessBest + ' m';
    cards.innerHTML = worlds.map((w, i) => `<article class="card">
    <img src="${asset('map-' + i)}" alt="" loading="lazy">
    <h3 class="waypoint">${w.name}</h3><p>${w.runner}</p>
    <div class="encounters"><a href="?map=${i + 1}&amp;boss=mini" aria-label="Boss phụ tại ${w.name}">Boss phụ</a>
    <a href="?map=${i + 1}&amp;boss=main" aria-label="Boss chính tại ${w.name}">Boss chính</a></div>
  </article>`).join('');
    setSound();
}
function close() { if (modal.open)
    modal.close(); }
function show(label, title, content, buttons, canClose = true) {
    panel.innerHTML = `${canClose ? '<button class="round close" data-act="close" aria-label="Đóng">' + icon('close') + '</button>' : ''}${label ? '<p class="context">' + label + '</p>' : ''}<h2 id="dialogTitle">${title}</h2>${content}${buttons ? '<div class="actions">' + buttons + '</div>' : ''}`;
    if (!modal.open)
        modal.showModal();
    panel.querySelector('.primary, .chosen, .close')?.focus({ preventScroll: true });
}
const btn = (act, label, primary = false) => `<button class="${primary ? 'primary' : 'secondary'}" data-act="${act}">${label}</button>`;
function help() {
    const names = ['Chuối', 'Chuối vàng ×5', 'Cuồng nộ', 'Khiên một lần', 'Nam châm', 'Siêu nhảy'];
    show('', 'Cách chơi', `<ul><li>Chạm màn hình, <kbd>Space</kbd> hoặc <kbd>↑</kbd> để nhảy. Giữ để nhảy cao hơn.</li><li>Nhấn thêm một lần trên không để nhảy đôi. Nhấn <kbd>P</kbd> hoặc <kbd>Esc</kbd> để tạm dừng.</li><li>Mỗi vùng có một boss phụ và một boss chính. Dùng ←/→ hoặc A/D để đổi vị trí, Space để nhảy. Né trọn đòn để làm boss mất sức.</li><li>Nhấn <kbd>X</kbd> hoặc nút Chiêu để dùng kỹ năng của nhân vật. Hồi chiêu 8 giây.</li><li>Thắng boss chính để đi tiếp và hóa thân thành chiến binh của vùng mới. Hai tim và khiên thuộc về cả lượt chạy.</li></ul><div class="help-props">${names.map((n, i) => '<span><i style="background-position:' + ((i + 5) % 4) * 100 / 3 + '% ' + Math.floor((i + 5) / 4) * 100 / 3 + '%"></i>' + n + '</span>').join('')}</div>`, btn('close', 'Đã hiểu', true));
}
function menu() {
    if (preview) {
        location.assign('./');
        return;
    }
    close();
    cancelAnimationFrame(raf);
    resetInput();
    view = 'home';
    stage = 0;
    run = null;
    home.hidden = false;
    arena.hidden = true;
    refresh();
    el('play').focus({ preventScroll: true });
}
let scheduled = -1, loadAttempt = 0, retryAt = 0, deathAt = 0;
function stream(r) {
    if (!renderer)
        return;
    r.nextReady = renderer.isReady(r.nextStage);
    if (r.nextReady || scheduled === r.nextStage || performance.now() < retryAt)
        return;
    const owner = renderer, id = r.nextStage;
    scheduled = id;
    void owner.preload(id).then(() => {
        if (run === r) {
            r.nextReady = true;
            loadAttempt = 0;
        }
    }).catch(error => {
        if (run === r) {
            if (++loadAttempt >= 2)
                console.warn('World preload failed', { stage: id, attempt: loadAttempt, error });
            retryAt = performance.now() + Math.min(5000, 500 * loadAttempt);
        }
    }).finally(() => { if (run === r)
        scheduled = -1; });
}
async function start() {
    if (view === 'loading')
        return;
    close();
    if (!preview)
        wakeSound();
    view = 'loading';
    stage = preview?.stage ?? 0;
    scheduled = -1;
    retryAt = 0;
    loadAttempt = 0;
    deathAt = 0;
    field.style.filter = '';
    el('play').disabled = true;
    el('play').lastElementChild.textContent = 'Đang vào rừng…';
    el('tutorial').hidden = false;
    el('tutorial').textContent = 'Đang tải đường chạy…';
    try {
        renderer ?? (renderer = new Renderer(field));
        await renderer.preload(stage);
        home.hidden = true;
        arena.hidden = false;
        await renderer.prepare(stage);
        el('play').disabled = false;
        el('play').lastElementChild.textContent = 'Bắt đầu chạy';
        const debugSeed = new URLSearchParams(location.search).get('seed');
        run = new Run(debugSeed !== null && /^-?\d+$/.test(debugSeed) ? Number(debugSeed) >>> 0 : Date.now(), preview);
        renderer.releaseExcept(stage, run.nextStage);
        if (!preview)
            stream(run);
        run.onSound = playSound;
        el('tutorial').innerHTML = 'Chạm hoặc giữ <kbd>Space</kbd> để nhảy · Nhấn lần hai để nhảy đôi';
        renderer.draw(run, run.stage, reduced.matches);
        hud();
        resume();
        if (document.hidden)
            pause();
    }
    catch (e) {
        el('play').disabled = false;
        el('play').lastElementChild.textContent = 'Bắt đầu chạy';
        view = 'result';
        show('WebGL', 'Chưa thể mở đường chạy', '<p id="errorMsg"></p>', btn('retry', 'Thử lại', true) + btn('home', 'Về hành trình'), false);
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
    show('Vùng ' + (stage + 1), 'Tạm dừng', `<p>${worlds[stage].name} · ${run.meters} m</p>`, btn('resume', 'Tiếp tục', true) + btn('home', 'Về hành trình'), false);
}
function finish(r) {
    view = 'result';
    resetInput();
    save.fruit += r.fruit;
    save.endlessBest = Math.max(save.endlessBest, r.meters);
    persist(save);
    show(worlds[r.stage].name, 'Kết thúc lượt chạy', `<p>${r.reason}</p><div class="summary"><div><small>Quãng đường</small><b>${r.meters} m</b></div><div><small>Điểm</small><b>${r.score}</b></div><div><small>Kỷ lục</small><b>${save.endlessBest} m</b></div></div>`, btn('retry', 'Chạy lại', true) + btn('home', 'Về hành trình'), false);
}
function hud() {
    if (!run)
        return;
    el('hudDistance').textContent = run.meters + ' m';
    el('hudMap').textContent = (run.leg + 1) + ' · ' + worlds[run.stage].name + ' · ' + worlds[run.stage].runner;
    const remaining = Math.max(0, Math.ceil(run.skillReady - run.clock));
    el('skill').disabled = remaining > 0;
    el('skill').textContent = disciplines[run.stage].skill + (remaining ? ' · ' + remaining + 's' : ' · X');
    el('fruitCount').textContent = String(run.fruit);
    el('hudPower').textContent = [run.hp + '/2 máu', run.shield ? 'Khiên' : '', run.rage > 0 ? 'Cuồng nộ ' + Math.ceil(run.rage) + 's' : '', run.magnet > 0 ? 'Nam châm ' + Math.ceil(run.magnet) + 's' : '', run.superJump > 0 ? 'Siêu nhảy ' + Math.ceil(run.superJump) + 's' : ''].filter(Boolean).join(' · ');
    el('meterFill').style.transform = 'scaleX(' + Math.min(1, run.mapMeters / run.target) + ')';
    const boss = run.boss;
    el('bossHud').hidden = !boss;
    el('bossControls').hidden = !boss;
    if (boss) {
        el('bossName').textContent = (boss.kind === 'mini' ? 'Boss phụ' : 'Boss chính · ' + (boss.phase + 1) + '/' + boss.phaseCount) + ' · ' + boss.name;
        el('bossHealth').style.transform = 'scaleX(' + (1 - boss.progressRatio) + ')';
        el('bossLives').textContent = preview ? 'Luyện tập' : Math.max(0, boss.hp) + '/2 máu' + (run.shield ? ' · Khiên' : '');
        el('bossStatus').textContent = boss.state === 'intro' ? 'Chuẩn bị' : boss.state === 'phase' ? 'Giai đoạn ' + (boss.phase + 1) : boss.state === 'victory' || boss.state === 'done' ? 'Chiến thắng' : boss.state === 'telegraph' || boss.state === 'active' ? boss.instruction : boss.parried ? 'Đỡ đòn thành công' : boss.hit ? 'Thử lại đòn này' : 'Né thành công';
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
        if (stage !== run.stage) {
            stage = run.stage;
            scheduled = -1;
            run.nextReady = false;
        }
    }
    if (!preview && run.transformation >= 1) {
        renderer.releaseExcept(stage, run.nextStage);
        stream(run);
    }
    renderer.draw(run, run.stage, reduced.matches);
    if (now - hudAt > 95) {
        hud();
        hudAt = now;
    }
    if (run.outcome !== 'running') {
        if (!deathAt)
            deathAt = now;
        field.style.filter = 'saturate(' + Math.max(.36, 1 - (now - deathAt) / 800) + ')';
        if (run.deathAge >= .55) {
            hud();
            finish(run);
            return;
        }
    }
    raf = requestAnimationFrame(frame);
}
el('help').onclick = help;
el('skill').onclick = () => { if (view === 'run')
    run?.skill(); };
el('atlasNav').onclick = () => el('atlas').scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' });
el('sound').onclick = () => { save.muted = !save.muted; persist(save); setSound(); if (!save.muted) {
    wakeSound();
    playSound('fruit');
} };
el('play').onclick = () => void start();
el('prev').onclick = () => cards.scrollBy({ left: -cards.clientWidth * .76, behavior: reduced.matches ? 'instant' : 'smooth' });
el('next').onclick = () => cards.scrollBy({ left: cards.clientWidth * .76, behavior: reduced.matches ? 'instant' : 'smooth' });
el('pause').onclick = pause;
panel.onclick = e => {
    const b = e.target.closest('button');
    if (!b)
        return;
    const a = b.dataset.act;
    if (a === 'close')
        close();
    else if (a === 'resume')
        resume();
    else if (a === 'home')
        menu();
    else if (a === 'retry')
        void start();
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
    if (previewTools.contains(e.target))
        return;
    if (view === 'run' && e.code === 'KeyX' && !e.repeat) {
        e.preventDefault();
        run?.skill();
    }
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
    renderer.draw(run, run.stage, reduced.matches);
} });
field.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); renderer = undefined; view = 'result'; show('WebGL', 'WebGL bị gián đoạn', '<p>Chờ trình duyệt khôi phục đồ họa, sau đó chạy lại map.</p>', btn('home', 'Về hành trình', true), false); });
refresh();
function warmFirstWorld() {
    if (view !== 'home' || document.hidden)
        return;
    try {
        renderer ?? (renderer = new Renderer(field));
        void renderer.preload(0).catch(() => { });
    }
    catch { /* Play can retry and present a WebGL error if needed. */ }
}
if (preview) {
    const map = previewTools.elements.namedItem('map');
    const boss = previewTools.elements.namedItem('boss');
    worlds.forEach((world, i) => map.add(new Option((i + 1) + ' · ' + world.name, String(i + 1))));
    map.value = String(preview.stage + 1);
    boss.value = preview.boss;
    previewTools.addEventListener('change', () => previewTools.requestSubmit());
    field.addEventListener('pointerdown', wakeSound, { once: true });
    field.addEventListener('keydown', wakeSound, { once: true });
    arena.classList.add('preview');
    previewTools.hidden = false;
    home.hidden = true;
    arena.hidden = false;
    void start();
}
else if ('requestIdleCallback' in window)
    window.requestIdleCallback(warmFirstWorld, { timeout: 1400 });
else
    setTimeout(warmFirstWorld, 250);
