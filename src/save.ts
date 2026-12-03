import { worlds } from './worlds.js'
const key='monkey-rush:expedition:v1'
export type Progress={cleared:number;selected:number;fruit:number;best:number[];endlessBest:number;muted:boolean}
const int=(v:unknown,max=Number.MAX_SAFE_INTEGER)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(0,Math.floor(v))):0
export const lastRunner=(cleared:number)=>Math.min(10,Math.max(0,cleared-1))
export function readSave():Progress{
  let s:Partial<Progress>={}
  try{
    const current=localStorage.getItem(key)
    if(current)s=JSON.parse(current)||{}
    else {
      const old=JSON.parse(localStorage.getItem('monkey-rush/profile/v1')||'null')
      if(old)s={cleared:old.endlessUnlocked&&old.unlockedStage===10?11:old.unlockedStage,selected:old.selectedCharacter,fruit:old.totalCoins,best:old.best,endlessBest:old.best?.[11]}
    }
  }catch{}
  const cleared=int(s.cleared,worlds.length)
  return {cleared,selected:int(s.selected,lastRunner(cleared)),fruit:int(s.fruit),best:worlds.map((_,i)=>int(s.best?.[i])),endlessBest:int(s.endlessBest),muted:s.muted===true}
}
export function persist(state:Progress){try{localStorage.setItem(key,JSON.stringify(state))}catch{/* Private browsing can disable persistence. */}}

