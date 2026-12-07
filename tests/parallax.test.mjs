import test from 'node:test'
import assert from 'node:assert/strict'
import { visibleChunks } from '../build/parallax.js'
test('layers cover both viewport edges during forward, reverse and resize',()=>{
  for(const w of [360,610,1250])for(const speed of [0,.08,.27,.6,1,1.3,1.6]){
    for(let step=0;step<1144;step++){
      const cam=7*(step<572?step:1143-step), tiles=[]
      visibleChunks(cam,speed,64,w,(id,x)=>tiles.push([id,x]))
      assert.ok(tiles[0][1]<=-64&&tiles.at(-1)[1]>=w)
      assert.ok(tiles.length<=Math.ceil(w/64)+4)
      for(let i=1;i<tiles.length;i++)assert.ok(Math.abs(tiles[i][1]-tiles[i-1][1]-64)<1e-8)
    }
  }
})
