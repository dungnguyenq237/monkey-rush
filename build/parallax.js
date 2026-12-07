// World coordinates stay fractional through vertex submission. Chunk identity also
// stays stable when moving backwards or when the viewport changes aspect ratio.
export function visibleChunks(camera, scroll, span, view, visit) {
    const offset = camera * scroll;
    const first = Math.floor(offset / span) - 1;
    const last = Math.ceil((offset + view) / span);
    for (let id = first; id <= last; id++)
        visit(id, id * span - offset);
}
export function variation(id, salt) {
    let n = Math.imul(id ^ salt, 0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
