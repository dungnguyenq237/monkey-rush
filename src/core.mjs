// Deterministic gameplay simulation. No DOM, GPU, or storage dependencies.
import {WARRIORS, worldAt} from "./catalog.mjs";
export const W=960, H=540, GROUND=420, PLAYER_X=174, ENDLESS=11, STEP=0.008333333333333333;
export const stagePalette=[["#285b57","#4c8265","#96b9a3","#f2d58a","#263d37","#91bc59"],["#255855","#417966","#9db9aa","#e7dba0","#2b4341","#a6ce66"],["#693e40","#a44c3b","#e28a59","#ffd58b","#35272b","#fa9b46"],["#182d56","#345b7e","#7792ad","#dceaff","#192d46","#79b8e2"],["#533c37","#987049","#d6ab74","#ffe0a0","#392e35","#e6a847"],["#405760","#a16b8c","#cba1b3","#f7dfda","#29454c","#ed91bb"],["#4385a0","#72afbb","#b9d9e0","#f9edd8","#385464","#98c99c"],["#775260","#a78a79","#dabf9f","#ffebc4","#51414c","#d8b28a"],["#27454d","#426973","#8baca9","#a5f9ef","#25343d","#42dace"],["#683955","#a75379","#d6a0b5","#ffe2d4","#432b47","#ed82b1"],["#273662","#42568b","#9aa9d5","#e8eeff","#1e2944","#75caff"],["#263e48","#557b82","#acc2b3","#f4dfac","#23343b","#f4c45c"]];
export const characterPalette=WARRIORS.map(w=>w.color);

function int(value,min,max,fallback=0){
 return Number.isInteger(value)?Math.min(max,Math.max(min,value)):fallback;
}

export function newProfile(){
 return {version:2,unlockedStage:0,unlockedCharacter:0,selectedCharacter:0,endlessUnlocked:false,totalCoins:0,best:Array(12).fill(0)};
}

export function normalizeProfile(value){
 const p=newProfile();
 if(!value||typeof value!=="object"||![1,2].includes(value.version))return p;
 p.unlockedStage=int(value.unlockedStage,0,10);
 // Map 1 has no character reward. Preserve completed worlds; migrate the former off-by-one reward.
 const maximumReward=value.endlessUnlocked===true&&p.unlockedStage===10?10:Math.max(0,p.unlockedStage-1);
 p.unlockedCharacter=Math.min(maximumReward,int(value.unlockedCharacter,0,10));
 p.selectedCharacter=int(value.selectedCharacter,0,p.unlockedCharacter);
 p.endlessUnlocked=value.endlessUnlocked===true&&p.unlockedStage===10&&p.unlockedCharacter===10;
 p.totalCoins=int(value.totalCoins,0,Number.MAX_SAFE_INTEGER);
 p.best=p.best.map((_,i)=>int(Array.isArray(value.best)?value.best[i]:0,0,Number.MAX_SAFE_INTEGER));
 return p;
}

export function canPlay(profile,stage){
 return Number.isInteger(stage)&&stage>=0&&(stage===ENDLESS?profile.endlessUnlocked:stage<=profile.unlockedStage);
}

function rng(seed){
 let s=seed>>>0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}

export function createRun(stage,character){
 if(!Number.isInteger(stage)||stage<0||stage>ENDLESS)throw new RangeError("Invalid stage");
 if(!Number.isInteger(character)||character<0||character>10)throw new RangeError("Invalid character");
 const endless=stage===ENDLESS;
 const run={stage,character,phase:"running",distance:0,goal:endless?Infinity:2800+stage*300,elapsed:0,foot:GROUND,velocity:0,jumpBuffer:0,landTimer:0,coins:0,obstacles:[],pickups:[],nextX:650,random:rng(0x71b9+stage*97),settled:false};
 populate(run,W*2);
 return run;
}

export function speedFor(run){
 return run.stage===ENDLESS?Math.min(470,315+run.distance/180):265+run.stage*14;
}

function populate(run,until){
 while(run.nextX<until&&run.nextX<run.goal+PLAYER_X-180){
  const x=run.nextX;
  const width=38+Math.floor(run.random()*29);
  const height=38+Math.floor(run.random()*29);
  const hazards=worldAt(run.stage).hazards;
  // Cosmetic obstacle variants share the original collision box in this pass.
  const kind=hazards[Math.floor(x/100)%hazards.length];
  run.obstacles.push({x,width,height,kind});
  run.pickups.push({x:x+width*.5,y:GROUND-height-52,collected:false});
  const speed=speedFor(run);
  run.nextX+=Math.max(275,speed*.82)+Math.floor(run.random()*100);
 }
}

export function requestJump(run){
 if(run.phase==="running")run.jumpBuffer=.12;
}

export function stepRun(run,dt=STEP){
 if(run.phase!=="running"||!Number.isFinite(dt)||dt<=0||dt>.05)return;
 if(run.jumpBuffer>0&&run.foot>=GROUND-.001){
  run.velocity=-695;
  run.jumpBuffer=0;
 }
 run.jumpBuffer=Math.max(0,run.jumpBuffer-dt);
 run.landTimer=Math.max(0,run.landTimer-dt);
 const wasAirborne=run.foot<GROUND-.001;
 run.velocity+=1750*dt;
 run.foot+=run.velocity*dt;
 if(run.foot>=GROUND){run.foot=GROUND;run.velocity=0;if(wasAirborne)run.landTimer=.12;}
 run.distance=Math.min(run.goal,run.distance+speedFor(run)*dt);
 run.elapsed+=dt;
 const x=run.distance+PLAYER_X;
 populate(run,run.distance+W*1.5);
 run.obstacles=run.obstacles.filter(o=>o.x+o.width>run.distance-140);
 run.pickups=run.pickups.filter(p=>p.x>run.distance-140);
 for(const o of run.obstacles){
  if(x+15>o.x&&x-15<o.x+o.width&&run.foot>GROUND-o.height+4&&run.foot-50<GROUND){
   run.phase="lost";
   return;
  }
 }
 for(const p of run.pickups){
  if(!p.collected&&Math.abs(p.x-x)<27&&Math.abs(p.y-(run.foot-30))<38){
   p.collected=true;
   run.coins++;
  }
 }
 if(run.distance>=run.goal)run.phase="won";
}

export function settleRun(profile,run){
 if(run.settled||!(run.phase==="won"||run.phase==="lost"))return profile;
 run.settled=true;
 const next={...profile,best:[...profile.best]};
 next.best[run.stage]=Math.max(next.best[run.stage],Math.floor(run.distance));
 next.totalCoins=Math.min(Number.MAX_SAFE_INTEGER,next.totalCoins+run.coins);
 if(run.phase==="won"&&canPlay(profile,run.stage)){
  if(run.stage<10){
   next.unlockedStage=Math.max(next.unlockedStage,run.stage+1);
   next.unlockedCharacter=Math.max(next.unlockedCharacter,run.stage);
  }else if(run.stage===10){next.unlockedCharacter=10;next.endlessUnlocked=true;}
 }
 return next;
}
