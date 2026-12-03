import {WARRIORS,WORLDS} from "./catalog.mjs";
import {GROUND} from "./core.mjs";
export const POSES=Object.freeze(["idle","run","jump","land"]);
export const ART_WIDTH=320, ART_HEIGHT=256, ART_ANCHOR_Y=240;
let available=false,pending;
export function hasArt(){return available;}
export function loadArt(){
 if(!pending)pending=(async()=>{
  try{
   const response=await fetch(new URL("../assets/manifest.json",import.meta.url));
   if(!response.ok)return false;
   const m=await response.json();
   available=m.version===1&&m.frameWidth===ART_WIDTH&&m.frameHeight===ART_HEIGHT&&m.footAnchorY===ART_ANCHOR_Y&&Array.isArray(m.characters)&&WARRIORS.every(w=>m.characters.includes(w.id))&&Array.isArray(m.worlds)&&WORLDS.every(w=>m.worlds.includes(w.id))&&Array.isArray(m.poses)&&POSES.every(p=>m.poses.includes(p));
   return available;
  }catch{return false;}
 })();
 return pending;
}
export function characterArt(index,pose){
 const warrior=WARRIORS[index];if(!warrior||!POSES.includes(pose))return null;
 return new URL("../assets/characters/"+warrior.id+"/"+pose+".webp",import.meta.url).href;
}
export function worldArt(index){const world=WORLDS[index];return world?new URL("../assets/worlds/"+world.id+".webp",import.meta.url).href:null;}
export function poseFor(run,mode){
 if(mode==="ready"||mode==="complete"&&run.phase==="won")return "idle";
 if(run.phase==="lost")return "land";
 if(run.foot<GROUND-1)return "jump";
 if(run.landTimer>0)return "land";
 return "run";
}
