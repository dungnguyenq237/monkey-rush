import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../build/game.js'
import {readPreview} from '../build/preview.js'
import {worlds} from '../build/worlds.js'

test('each link opens its boss immediately and loops all phases with an idle player',()=>{
  for(const [stage] of worlds.entries())for(const kind of ['mini','main']){
    const options=readPreview('?map='+(stage+1)+'&boss='+kind)
    assert.deepEqual(options,{stage,boss:kind})
    const run=new Run(731,options),first=run.boss
    assert.equal(first.kind,kind)
    assert.equal(first.stage,stage)
    const casts=new Set(),recoveries=new Set()
    for(let i=0;i<120*150&&first===run.boss;i++){
      const key=first.phase+'-'+first.progress
      if(first.state==='active')casts.add(key)
      if(first.state==='recovery')recoveries.add(key)
      run.tick(1/120)
    }
    assert.equal(casts.size,first.total)
    assert.deepEqual(casts,recoveries)
    assert.notEqual(run.boss,first)
    assert.equal(run.boss.kind,kind)
    assert.equal(run.stage,stage)
    assert.equal(run.hp,2)
    assert.equal(run.distance,0)
  }
})

test('ordinary and malformed URLs stay in the campaign',()=>{
  for(const query of ['','?seed=731','?map=0&boss=main','?map=12&boss=main','?map=2','?map=1&boss=undefined','?map=1.5&boss=mini']){
    assert.equal(readPreview(query),null)
    assert.equal(new Run(1,readPreview(query)).boss,null)
  }
})
