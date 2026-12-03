// Deterministic gameplay simulation. No DOM, GPU, or storage dependencies.
export const W=960, H=540, GROUND=420, PLAYER_X=174, ENDLESS=11, STEP=0.008333333333333333;
export const stagePalette=[["#163b3e","#3c786b","#80b5a0","#efd098","#213c39","#dbab59"],["#332b58","#66519a","#b6a7dd","#ffe0a8","#332641","#da779b"],["#694032","#b46e48","#edaa69","#ffe1aa","#502f29","#e8a44c"],["#1e354b","#426e89","#91c8dd","#e5f5ff","#1b303f","#75d5ef"],["#4a294d","#8c4d74","#e8a1a6","#ffe4b7","#38263e","#ef8eab"],["#253657","#4c69a0","#93abdb","#e3d6ff","#222941","#93d4ff"],["#4c3e27","#8b8150","#d3c67d","#fff0b8","#363627","#c5c765"],["#332a44","#755581","#c2a3c7","#ead8d9","#2a2231","#f09b6c"],["#54262d","#a64e44","#e78962","#ffe1a2","#412329","#ffb45c"],["#263e47","#527d85","#9acac1","#deebc9","#25363b","#9ce5b9"],["#252b55","#535695","#aaa4e2","#f6dfbf","#20253e","#ffe0a0"],["#182c40","#3c6476","#9cb7ba","#f6d6a2","#1a2737","#f6c95c"]];
export const characterPalette=["#e8a65e","#5ec8de","#c594ef","#ef7982","#93d88d","#e9c45e","#91a1f5","#f1a4c9","#fa9359","#a9e3d4","#dfd8f8"];

function int(value,min,max,fallback=0){
 return Number.isInteger(value)?Math.min(max,Math.max(min,value)):fallback;
}

export function newProfile(){
 return {version:1,unlockedStage:0,unlockedCharacter:0,selectedCharacter:0,endlessUnlocked:false,totalCoins:0,best:Array(12).fill(0)};
}

export function normalizeProfile(value){
 const p=newProfile();
 if(!value||typeof value!=="object"||value.version!==1)return p;
 p.unlockedStage=int(value.unlockedStage,0,10);
 p.unlockedCharacter=Math.min(p.unlockedStage,int(value.unlockedCharacter,0,10));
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
 const run={stage,character,phase:"running",distance:0,goal:endless?Infinity:2800+stage*300,elapsed:0,foot:GROUND,velocity:0,jumpBuffer:0,coins:0,obstacles:[],pickups:[],nextX:650,random:rng(0x71b9+stage*97),settled:false};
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
  run.obstacles.push({x,width,height});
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
 run.velocity+=1750*dt;
 run.foot+=run.velocity*dt;
 if(run.foot>=GROUND){run.foot=GROUND;run.velocity=0;}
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
   next.unlockedCharacter=Math.max(next.unlockedCharacter,run.stage+1);
  }else if(run.stage===10){next.endlessUnlocked=true;}
 }
 return next;
}
