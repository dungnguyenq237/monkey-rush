// Drive only public inputs. All movement, collisions, pickups and terrain stay live.
function dodge(run){
  const b=run.boss
  let target=300
  if(b.state==='telegraph'||b.state==='active'){
    if(b.attack==='fan')target=b.target<300?Math.min(575,b.target+140):Math.max(25,b.target-140)
    else if(b.attack==='rift')target=b.target
    else if(b.attack==='pinion'||b.attack==='antler')target=b.target<300?Math.min(550,b.target+105):Math.max(50,b.target-105)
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
export function steer(run){
    if(run.boss){dodge(run);return}
    run.moveAxis=0
    const hazard=run.hazards.find(h=>!h.hit&&h.x>run.distance-10)
    const ground=run.ground.find(g=>g.end>run.distance)
    const obstacle=(hazard?.x??Infinity)-run.distance
    const ledge=(ground?.end??Infinity)-run.distance
    const overGap=!run.ground.some(g=>run.distance>=g.start&&run.distance<=g.end)
    if(run.grounded&&(obstacle>0&&obstacle<run.speed*.29||ledge>0&&ledge<run.speed*.14))run.jump()
    else if(!run.grounded&&run.jumps===1&&run.velocity<0&&run.height<46&&(obstacle<run.speed*.27||overGap))run.jump()

}
