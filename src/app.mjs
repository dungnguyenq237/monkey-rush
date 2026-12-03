import {STEP,ENDLESS,characterPalette,newProfile,normalizeProfile,canPlay,createRun,requestJump,stepRun,settleRun} from "./core.mjs";
import {createRenderer} from "./renderer.mjs";
import {worldAt,warriorAt} from "./catalog.mjs";
import {loadArt,hasArt,worldArt,characterArt} from "./art.mjs";
const $=id=>{const el=document.getElementById(id);if(!el)throw new Error("Missing UI: "+id);return el;};
const canvas=$("canvas"),overlay=$("overlay"),primary=$("primary"),secondary=$("secondary"),pauseButton=$("pause"),jumpButton=$("jump");
const key="monkey-rush/profile/v1";
let profile=newProfile();
try{profile=normalizeProfile(JSON.parse(localStorage.getItem(key)||"null"));}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(profile));}catch{/* Private browsing or quota: gameplay remains available. */}}
let stage=0,run=createRun(stage,profile.selectedCharacter),mode="ready",last=0,acc=0,renderer;
const stageName=i=>worldAt(i).name;
function announce(text){$("status").textContent=text;}
function syncHud(){
 $("world").textContent=stageName(stage);
 $("distance").textContent=Math.floor(run.distance)+(Number.isFinite(run.goal)?" / "+run.goal:"")+" m";
 $("coins").textContent="Bananas: "+run.coins;
}
function show(kicker,title,message,label,next=false){
 overlay.hidden=false;$("overlay-kicker").textContent=kicker;$("overlay-title").textContent=title;$("overlay-text").textContent=message;primary.textContent=label;primary.disabled=false;secondary.hidden=!next;
}
function setMode(next){
 mode=next;acc=0;last=0;
 pauseButton.disabled=mode!=="playing"&&mode!=="paused";pauseButton.textContent=mode==="paused"?"Resume":"Pause";
 jumpButton.disabled=mode!=="playing";
}
function decorateChoice(button,label,url,detail){
 const title=document.createElement("span");title.textContent=label;button.replaceChildren();
 if(hasArt()&&url){const image=document.createElement("img");image.alt="";image.loading="lazy";image.decoding="async";image.src=url;image.onerror=()=>image.remove();button.append(image);}
 button.append(title);button.title=detail;
}
function selection(){
 const worlds=$("worlds"),characters=$("characters");
 worlds.replaceChildren();characters.replaceChildren();
 for(let i=0;i<=ENDLESS;i++){
  const b=document.createElement("button");b.type="button";b.textContent=stageName(i);decorateChoice(b,stageName(i),worldArt(i),worldAt(i).description);b.disabled=!canPlay(profile,i)||mode==="playing"||mode==="paused"||mode==="error";b.setAttribute("aria-label",stageName(i)+(canPlay(profile,i)?"":" — locked"));b.setAttribute("aria-pressed",String(stage===i));
  b.addEventListener("click",()=>{stage=i;ready();});worlds.append(b);
 }
 for(let i=0;i<11;i++){
  const b=document.createElement("button");b.type="button";b.textContent=warriorAt(i).name;decorateChoice(b,warriorAt(i).name,characterArt(i,"idle"),warriorAt(i).gear);b.style.borderBottomColor=characterPalette[i];b.style.borderBottomWidth="3px";b.disabled=i>profile.unlockedCharacter||mode==="playing"||mode==="paused"||mode==="error";b.setAttribute("aria-label",warriorAt(i).name+(i>profile.unlockedCharacter?" — locked":""));b.setAttribute("aria-pressed",String(profile.selectedCharacter===i));
  b.addEventListener("click",()=>{profile={...profile,selectedCharacter:i};save();ready();});characters.append(b);
 }
 $("collection").textContent=(profile.unlockedCharacter+1)+" / 11 unlocked · "+profile.totalCoins+" lifetime bananas";
}
function ready(){
 run=createRun(stage,profile.selectedCharacter);setMode("ready");show("READY TO RUN",stageName(stage),worldAt(stage).description+" · Jump over obstacles and collect bananas.","Start run");syncHud();selection();
}
function start(){
 run=createRun(stage,profile.selectedCharacter);setMode("playing");overlay.hidden=true;syncHud();selection();announce(stageName(stage)+" started");
}
function togglePause(){
 if(mode==="playing"){setMode("paused");show("PAUSED",stageName(stage),"Your run is paused.","Resume");selection();announce("Paused");}
 else if(mode==="paused"){setMode("playing");overlay.hidden=true;selection();announce("Resumed");}
}
function complete(){
 profile=settleRun(profile,run);save();setMode("complete");
 const won=run.phase==="won",next=won&&stage<ENDLESS&&canPlay(profile,stage+1);
 show(won?"WORLD COMPLETE":"RUN ENDED",won?"Nicely done.":"Try another run.",won&&stage===0?"Tutorial complete. Emerald Ruins unlocked.":won&&stage===10?"Thunder Apostle and Endless Challenge unlocked.":won?"Unlocked "+warriorAt(stage).name+" and "+stageName(stage+1)+".":"Distance: "+Math.floor(run.distance)+" m · Bananas: "+run.coins, "Retry",next);selection();announce(won?"World completed":"Run ended");
}
function jump(){if(mode==="playing")requestJump(run);}
primary.addEventListener("click",()=>{if(mode==="error"){location.reload();return;}if(mode==="paused")togglePause();else start();});
secondary.addEventListener("click",()=>{if(stage<ENDLESS&&canPlay(profile,stage+1)){stage++;ready();}});
pauseButton.addEventListener("click",togglePause);jumpButton.addEventListener("pointerdown",e=>{e.preventDefault();jump();});jumpButton.addEventListener("click",e=>{if(e.detail===0)jump();});canvas.addEventListener("pointerdown",jump);
window.addEventListener("keydown",e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==="Escape"){togglePause();return;}
 if(e.code==="Space"||e.code==="ArrowUp"){
  if(e.target instanceof HTMLButtonElement&&e.code==="Space")return;
  if(mode==="playing"){e.preventDefault();jump();}
 }
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&mode==="playing")togglePause();});
function error(message){
 console.error("[Monkey Rush]",message);setMode("error");show("RENDERER ERROR","WebGL unavailable",String(message),"Reload");selection();announce("Renderer error");
}
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();error("Graphics context lost. Reload to restart.");});
function frame(now){
 if(mode==="error")return;
 if(mode==="playing"){
  if(last)acc+=Math.min(.1,(now-last)/1000);
  last=now;
  while(acc>=STEP&&run.phase==="running"){stepRun(run,STEP);acc-=STEP;}
  syncHud();
  if(run.phase!=="running")complete();
 }
 renderer.draw(run,mode);requestAnimationFrame(frame);
}
try{renderer=createRenderer(canvas);ready();requestAnimationFrame(frame);loadArt().then(ok=>{const status=$("art-status");status.textContent=ok?"Reference-derived pose art loaded. Environment art and multi-frame animations remain in development.":"Reference sprite pack not installed. Using temporary procedural art.";selection();});}catch(e){error(e instanceof Error?e.message:String(e));}
