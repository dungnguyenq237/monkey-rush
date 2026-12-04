import test from 'node:test'
import assert from 'node:assert/strict'
import { BossEncounter, ARENA_WIDTH } from '../build/boss.js'
import { Run } from '../build/game.js'
const dt=1/120
function until(b,fn,step=()=>b.tick(dt,0,0),limit=15000){
  for(let i=0;i<limit&&!fn();i++)step()
  assert.ok(fn(),'state did not advance: '+b.state)
}
test('boss entry freezes distance, grants exactly two hearts, and preserves shield',()=>{
  const r=new Run(0)
  r.distance=4800;r.shield=true;r.rage=4;r.grace=5
  // Main cannot be bypassed; fallback starts mini first.
  r.tick(dt)
  assert.equal(r.boss?.kind,'mini');assert.equal(r.boss.hp,2);assert.equal(r.shield,true)
  const distance=r.distance,clock=r.clock
  for(let i=0;i<120;i++)r.tick(dt)
  assert.equal(r.distance,distance);assert.ok(r.clock>clock);assert.equal(r.rage,0)
})
test('movement clamps, reverses and stops',()=>{
  const b=new BossEncounter('mini')
  for(let i=0;i<500;i++)b.tick(dt,1,100)
  assert.ok(b.x<ARENA_WIDTH);assert.equal(b.vx,0)
  for(let i=0;i<500;i++)b.tick(dt,-1,100)
  assert.ok(b.x>0);assert.equal(b.vx,0);assert.equal(b.facing,-1)
})
test('telegraphs are harmless, hits do not advance the boss, and each pattern hits once',()=>{
  const b=new BossEncounter('mini')
  until(b,()=>b.state==='telegraph')
  assert.equal(b.zones().length,0)
  assert.equal(b.zones(true).length,1)
  let hits=0
  until(b,()=>b.state==='recovery',()=>{if(b.tick(dt,0,0))hits++})
  assert.equal(hits,1);assert.equal(b.completed,0)
})
test('clean dodge advances the encounter; no hit means no automatic damage',()=>{
  const b=new BossEncounter('mini')
  until(b,()=>b.state==='recovery',()=>b.tick(dt,0,100))
  assert.equal(b.completed,1);assert.equal(b.hp,2)
})
test('shield absorbs the first valid boss hit; subsequent hits remove hearts',()=>{
  const r=new Run(0);r.distance=4800;r.shield=true;r.tick(dt)
  const b=r.boss
  for(let i=0;i<12000&&r.outcome==='running';i++)r.tick(dt)
  assert.equal(r.outcome,'lost');assert.equal(r.shield,false);assert.equal(b.hp,0)
})
test('non-Jade maps and endless do not receive the new encounters',()=>{
  const r=new Run(1);r.distance=r.target*12;r.tick(dt)
  assert.equal(r.boss,null)
  const e=new Run(0,true);e.distance=e.target*12;e.tick(dt)
  assert.equal(e.boss,null)
})
