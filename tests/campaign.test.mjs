import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../build/game.js'
import { worlds } from '../build/worlds.js'
import { lastRunner, readSave } from '../build/save.js'

import { steer } from './driver.mjs'
function drive(run,steps){
  for(let i=0;i<steps&&run.outcome==='running';i++){steer(run);run.tick(1/120)}
}
test('Seeded expedition survives 30 simulated minutes with two bosses per world and bounded terrain',()=>{
  const r=new Run(731),seen=[],bosses=[],entered=new Set()
  let peak=0
  for(let i=0;i<120*60*30;i++){
    const prev=r.stage,meters=r.distance,hp=r.hp,fruit=r.fruit,shield=r.shield
    drive(r,1)
    if(r.boss&&!entered.has(r.boss)){entered.add(r.boss);bosses.push(r.boss.kind)}
    if(prev!==r.stage){
      seen.push(prev);assert.equal(r.hp,hp);assert.equal(r.shield,shield);assert.ok(r.fruit>=fruit)
      assert.deepEqual(bosses.splice(0),['mini','main']);assert.notEqual(r.stage,prev)
    }
    peak=Math.max(peak,r.items.length)
    assert.ok(r.distance>=meters);assert.equal(r.outcome,'running','lost on '+r.stage+' at '+r.meters)
  }
  assert.equal(seen[0],0);assert.equal(new Set(seen.slice(0,11)).size,11);assert.ok(seen.length>18)
  assert.ok(peak<60);assert.ok(r.speed>300);assert.ok(r.ground.length<10)
})
test('Slow destination extends a playable bridge without spending health or blocking a jump',()=>{
  const r=new Run(5);r.nextReady=false
  while(!r.exiting&&r.clock<200&&r.outcome==='running')drive(r,1)
  assert.ok(r.exiting);const old=r.distance
  r.hp=1;r.shield=true;r.jump()
  for(let i=0;i<120*8;i++)r.tick(1/120)
  assert.ok(r.distance>old+1800);assert.equal(r.stage,0);assert.ok(r.grounded)
  r.nextReady=true;r.tick(1/120);assert.notEqual(r.stage,0);assert.equal(r.hp,1);assert.ok(r.shield)
})
test('Third jump is ignored until landing',()=>{
  const r=new Run(0);r.jump();r.jump();r.tick(.02);const vy=r.velocity;r.jump();assert.equal(r.velocity,vy)
})
test('A collision ends the run once',()=>{
  const r=new Run(0);for(let i=0;i<3500;i++)r.tick(1/120)
  assert.equal(r.outcome,'lost');const distance=r.distance;r.tick(1);assert.equal(r.distance,distance)
})
test('Corrupt progress cannot equip locked runners or crash startup',()=>{
  for(const raw of ['{','null','{"cleared":1,"selected":9}','{"best":[],"selected":-3}']){
    globalThis.localStorage={getItem:()=>raw}
    const s=readSave();assert.ok(s.selected<=s.cleared);assert.equal(s.best.length,11)
  }
  delete globalThis.localStorage
})


test('The tutorial opens a world, and maps 2–11 grant their own warriors',()=>{
  assert.deepEqual(Array.from({length:12},(_,i)=>lastRunner(i)),[0,0,1,2,3,4,5,6,7,8,9,10])
})
test('A completed foundation profile retains its final character and endless record',()=>{
  globalThis.localStorage={getItem:key=>key==='monkey-rush/profile/v1'?JSON.stringify({
    version:2,unlockedStage:10,unlockedCharacter:10,selectedCharacter:10,endlessUnlocked:true,totalCoins:51,best:[...Array(11).fill(100),983]
  }):null}
  try {
    const p=readSave();assert.equal(p.cleared,11);assert.equal(p.selected,10);assert.equal(p.endlessBest,983);assert.equal(p.fruit,51)
  }finally{delete globalThis.localStorage}
})

test('seeded map bag replays and avoids a duplicate across reshuffles',async()=>{
  const {Itinerary}=await import('../build/expedition.js')
  const route=seed=>{
    const bag=new Itinerary(seed),ids=[0]
    while(ids.length<110)ids.push(bag.draw(ids.at(-1)))
    return ids
  }
  const ids=route(731)
  assert.deepEqual(ids,route(731));assert.notDeepEqual(ids,route(732))
  for(let i=0;i<ids.length;i+=11)assert.equal(new Set(ids.slice(i,i+11)).size,11)
  assert.ok(ids.every((id,i)=>!i||id!==ids[i-1]))
})
test('a cast releases after anticipation and cannot bypass its cooldown',()=>{
  const r=new Run(17);r.skill()
  assert.ok(r.grounded)
  for(let i=0;i<18;i++)r.tick(1/120)
  assert.equal(r.jumps,1)
  const at=r.skillAt;r.skill();assert.equal(r.skillAt,at)
})
test('stance sole stays on one world coordinate as speed changes',async()=>{
  const {footfall}=await import('../build/locomotion.js')
  for(const stride of [96,109,129]){
    let distance=0,gait=0
    const planted=footfall(0,stride,105).sole*105
    for(const speed of [250,290,394,250,394,310]){
      distance+=speed/120;gait+=speed/120/stride
      const f=footfall(gait,stride,105)
      assert.equal(f.support,1)
      assert.ok(Math.abs(distance+f.sole*105-planted)<1e-8)
    }
  }
})
