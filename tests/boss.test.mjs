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
  r.distance=4800;r.ground=[{start:4200,end:5600}];r.shield=true;r.rage=4;r.grace=5
  // Main cannot be bypassed; fallback starts mini first.
  r.tick(dt)
  assert.equal(r.boss?.kind,'mini');assert.equal(r.boss.hp,2);assert.equal(r.shield,true)
  const distance=r.distance,clock=r.clock
  for(let i=0;i<120;i++)r.tick(dt)
  assert.equal(r.distance,distance);assert.ok(r.clock>clock);assert.ok(r.rage>0)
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
  const r=new Run(0);r.distance=4800;r.ground=[{start:4200,end:5600}];r.shield=true;r.tick(dt)
  const b=r.boss
  for(let i=0;i<12000&&r.outcome==='running';i++)r.tick(dt)
  assert.equal(r.outcome,'lost');assert.equal(r.shield,false);assert.equal(b.hp,0)
})
test('every biome has two named guardians with playable phases and safe warnings',()=>{
  const names=new Set()
  for(let stage=0;stage<11;stage++)for(const kind of ['mini','main']){
    const b=new BossEncounter(kind,stage,8);names.add(b.name)
    until(b,()=>b.state==='telegraph');assert.deepEqual(b.zones(),[])
    assert.ok(b.zones(true).length);assert.ok(b.pattern.warning>=.72)
  }
  assert.equal(names.size,22)
})
test('the return blade crosses the same place twice in opposite directions',()=>{
  const b=new BossEncounter('mini');b.progress=2;b.state='active'
  const at=fraction=>{b.time=b.pattern.active*fraction;return b.zones()[0]}
  assert.ok(Math.abs(at(.25).x-at(.75).x)<1e-8)
  assert.ok((at(.3).x-at(.2).x)*(at(.8).x-at(.7).x)<0)
})
test('paired pinions fall in sequence onto the original locked mark',()=>{
  const b=new BossEncounter('mini');b.progress=1;b.target=220;b.state='telegraph'
  const marks=b.zones(true).map(z=>z.x)
  b.x=513;b.state='active';b.time=b.pattern.active*.45
  const falling=b.zones()
  assert.deepEqual(falling.map(z=>z.x),marks)
  assert.ok(falling[0].y<falling[1].y)
})
test('crown leaves the telegraphed lane open throughout its descent',()=>{
  const b=new BossEncounter('main');b.phase=2;b.progress=0;b.state='telegraph'
  const safeX=b.safeLane*200+100
  const clear=zones=>zones.every(z=>Math.abs(z.x-safeX)>z.w/2+13)
  assert.ok(clear(b.zones(true)))
  b.state='active'
  for(let t=0;t<b.pattern.active;t+=1/120){b.time=t;assert.ok(clear(b.zones()))}
})

test('recovery belongs to the attack that just finished, including its duration',()=>{
  const b=new BossEncounter('mini')
  const first=b.pattern
  until(b,()=>b.state==='recovery',()=>b.tick(dt,0,110))
  assert.equal(b.pattern,first)
  assert.equal(b.duration,first.recovery)
  until(b,()=>b.state==='telegraph')
  assert.equal(b.attack,'pinion')
})

test('the player can move and finish a jump while a defeated guardian withdraws',()=>{
  const r=new Run(19),boss=new BossEncounter('main')
  r.boss=boss;boss.state='victory'
  r.jump();r.moveAxis=1
  const start=boss.x
  for(let i=0;i<12;i++)r.tick(dt)
  assert.ok(r.height>15);assert.ok(boss.x>start)
  for(let i=0;i<125;i++)r.tick(dt)
  assert.equal(r.height,0);assert.equal(r.grounded,true)
  assert.equal(boss.zones().length,0)
})
