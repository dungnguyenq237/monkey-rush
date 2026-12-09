import { worlds } from './worlds.js';
export function readPreview(search) {
    const params = new URLSearchParams(search);
    const map = params.get('map'), boss = params.get('boss');
    if (!map || !/^\d{1,2}$/.test(map) || (boss !== 'mini' && boss !== 'main'))
        return null;
    const stage = Number(map) - 1;
    return stage >= 0 && stage < worlds.length ? { stage, boss } : null;
}
