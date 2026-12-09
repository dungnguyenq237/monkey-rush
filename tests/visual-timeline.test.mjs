import test from 'node:test'
import assert from 'node:assert/strict'
import { coverLandscape } from '../build/biome-backdrop.js'
import { BossEncounter } from '../build/boss.js'
import { paintCast } from '../build/cast-sequence.js'
import { guardianMotion } from '../build/guardian-motion.js'

test('landscape UVs preserve aspect and leave displacement room in portrait and ultrawide',()=>{
  for(const [w,h] of [[390,844],[960,540],[2560,720]])for(let distance=-30000;distance<=30000;distance+=790){
    const uv=coverLandscape(w,h,764,508,distance)
    assert.ok(Math.abs(uv.w*764/(uv.h*508)-w/h)<1e-8)
    assert.ok(uv.x>.008&&uv.y>.008&&uv.x+uv.w<.992&&uv.y+uv.h<.992)
  }
})

test('both guardians paint every move from its cast through the last recovery frame',()=>{
  const seen=new Set()
  for(let stage=0;stage<11;stage++)for(const kind of ['mini','main']){
    const b=new BossEncounter(kind,stage)
    for(let phase=0;phase<b.phaseCount;phase++){
      b.phase=phase
      for(let i=0;i<6;i++){
        b.progress=i
        const stages=new Set()
        for(const state of ['telegraph','active','recovery'])for(const time of [.03,.49,.95]){
          b.state=state;b.time=time*b.duration
          const frames=[]
          paintCast(b,guardianMotion(b,960,220,false),220,960,365,false,(row,frame,x,y,w,h,opacity)=>{
            assert.ok([row,frame,x,y,w,h,opacity].every(Number.isFinite))
            assert.ok(w>0&&h>0&&opacity>=0&&opacity<=1&&frame>=0&&frame<=5)
            if(opacity>0)frames.push(frame)
          })
          assert.ok(frames.length>0)
          for(const f of frames)stages.add(Math.round(f))
        }
        assert.ok(stages.size>=5)
        seen.add(b.attack)
      }
      b.progress=0
    }
  }
  assert.equal(seen.size,8)
})
