import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../build/game.js'
import { worlds } from '../build/worlds.js'
import { lastRunner, readSave } from '../build/save.js'

// Drive only public inputs. All movement, collisions, pickups and terrain stay live.
function dodge(run){
  const b=run.boss
  let target=300
  if(b.state==='telegraph'||b.state==='active'){
    if(b.attack==='pinion'||b.attack==='antler')target=b.target<300?Math.min(550,b.target+105):Math.max(50,b.target-105)
    else if(b.attack==='crown')target=b.safeLane*200+100
    else if(b.state==='active'){
      const z=b.zones()[0]
      const direction=b.attack==='echo'&&b.time>b.pattern.active/2?-b.side:b.side
      const toward=(b.x-z.x)*direction
      if(toward>=0&&toward<105&&run.grounded)run.jump()
    }
  }
  run.moveAxis=Math.abs(target-b.x)>9?Math.sign(target-b.x):0
}
function drive(run,limit=35000){
  for(let i=0;i<limit&&run.outcome==='running';i++){
    if(run.boss){dodge(run);run.tick(1/120);continue}
    run.moveAxis=0
    const hazard=run.hazards.find(h=>!h.hit&&h.x>run.distance-10)
    const ground=run.ground.find(g=>g.end>run.distance)
    const obstacle=(hazard?.x??Infinity)-run.distance
    const ledge=(ground?.end??Infinity)-run.distance
    const overGap=!run.ground.some(g=>run.distance>=g.start&&run.distance<=g.end)
    if(run.grounded&&(obstacle>0&&obstacle<run.speed*.29||ledge>0&&ledge<run.speed*.14))run.jump()
    else if(!run.grounded&&run.jumps===1&&run.velocity<0&&run.height<46&&(obstacle<run.speed*.27||overGap))run.jump()
    run.tick(1/120)
  }
}
for(const [i,world] of worlds.entries())test('Reach the finish in '+world.name,()=>{
  const r=new Run(i);drive(r)
  assert.equal(r.outcome,'clear');assert.equal(r.meters,r.target);assert.ok(r.fruit>0)
})
test('Endless continues beyond the final gate and retires old entities',()=>{
  const r=new Run(10,true,11*3413);drive(r,5000)
  assert.equal(r.outcome,'running');assert.ok(r.meters>r.target);assert.ok(r.items.length<50);assert.ok(r.ground.length<8)
})
test('Third jump is ignored until landing',()=>{
  const r=new Run(0);r.jump();r.jump();r.tick(.02);const vy=r.velocity;r.jump();assert.equal(r.velocity,vy)
})
test('A collision ends the run once',()=>{
  const r=new Run(0);for(let i=0;i<500;i++)r.tick(1/120)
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
