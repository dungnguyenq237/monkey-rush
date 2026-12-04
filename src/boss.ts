// Fixed-step, deterministic dodge encounters. Geometry is shared with the renderer.
export const ARENA_WIDTH=600
export const PLAYER_RADIUS=13
export const PLAYER_BODY=53
export type BossKind='mini'|'main'
export type Attack='wave'|'seed'|'root'|'storm'
export type BossState='intro'|'telegraph'|'active'|'recovery'|'phase'|'victory'|'done'
export type BossCue='warn'|'attack'|'phase'|'bossWin'
export type Zone={x:number;y:number;w:number;h:number}
export const BOSS_NAMES:Record<BossKind,string>={mini:'Banyan Sentinel',main:'Jade Naga'}
export const ATTACK_NAMES:Record<Attack,string>={wave:'Sóng chấn động — nhảy!',seed:'Ngọc độc — nhảy cao!',root:'Rễ trồi — rời vùng đỏ!',storm:'Bão ngọc — vào vùng sáng!'}
type Pattern={attack:Attack;warning:number;active:number;recovery:number}
const wave:Pattern={attack:'wave',warning:.95,active:1.75,recovery:.55}
const seed:Pattern={attack:'seed',warning:1,active:1.85,recovery:.65}
const root:Pattern={attack:'root',warning:1.15,active:.48,recovery:.6}
const storm:Pattern={attack:'storm',warning:1.65,active:.6,recovery:.7}
const MINI:readonly Pattern[][]=[[wave,root,wave,root]]
const MAIN:readonly Pattern[][]=[[wave,seed,root],[storm,seed,root],[wave,storm,seed,root]]
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
export class BossEncounter {
  readonly name:string
  private readonly phases:readonly Pattern[][]
  readonly total:number
  state:BossState='intro'
  time=0
  elapsed=0
  hp=2
  x=144
  vx=0
  facing:1|-1=1
  travel=0
  phase=0
  progress=0
  completed=0
  attempt=0
  target=144
  safeLane=1
  side:1|-1=1
  hit=false
  cue:BossCue|null=null
  constructor(readonly kind:BossKind){
    this.name=BOSS_NAMES[kind]
    this.phases=kind==='mini'?MINI:MAIN
    this.total=this.phases.reduce((sum,p)=>sum+p.length,0)
  }
  get pattern(){return this.phases[this.phase][Math.min(this.progress,this.phases[this.phase].length-1)]}
  get attack(){return this.pattern.attack}
  get phaseCount(){return this.phases.length}
  get progressRatio(){return this.completed/this.total}
  get canMove(){return this.state!=='victory'&&this.state!=='done'}
  get warningProgress(){return clamp(this.time/this.pattern.warning,0,1)}
  get duration(){return this.state==='intro'?1.45:this.state==='phase'?1.25:this.state==='victory'?1.35:this.state==='telegraph'?this.pattern.warning:this.state==='active'?this.pattern.active:this.pattern.recovery}
  private begin(){
    this.target=this.x
    const lane=Math.min(2,Math.floor(this.x/200))
    // Select a reachable neighbouring lane; never mark all lanes dangerous.
    this.safeLane=lane===0?1:lane===2?1:this.attempt%2===0?0:2
    this.side=this.attempt%2===0?1:-1
    this.hit=false
    this.state='telegraph';this.time=0;this.cue='warn'
  }
  // x is the center; y is the lower edge, measured upward from ground.
  zones(warning=false):Zone[]{
    if(this.state!==(warning?'telegraph':'active'))return []
    const p=this.pattern
    if(p.attack==='root')return [{x:this.target,y:0,w:132,h:170}]
    if(p.attack==='storm'){
      return [0,1,2].filter(i=>i!==this.safeLane).map(i=>({x:100+i*200,y:0,w:200,h:220}))
    }
    const w=p.attack==='wave'?46:36,h=p.attack==='wave'?26:24,y=p.attack==='wave'?0:29
    const origin=this.side===1?-w/2:ARENA_WIDTH+w/2
    const speed=(ARENA_WIDTH+w)/p.active
    const x=warning?origin+this.side*w:origin+this.side*this.time*speed
    return [{x,y,w,h}]
  }
  tick(dt:number,axis:number,feet:number):boolean{
    if(this.state==='done')return false
    this.elapsed+=dt;this.time+=dt;this.cue=null
    const old=this.x
    const input=this.canMove?clamp(axis,-1,1):0
    if(input!==0)this.facing=input>0?1:-1
    const target=input*260
    const rate=input===0?2200:1700
    this.vx+=clamp(target-this.vx,-rate*dt,rate*dt)
    this.x=clamp(this.x+this.vx*dt,PLAYER_RADIUS+5,ARENA_WIDTH-PLAYER_RADIUS-5)
    if(this.x===PLAYER_RADIUS+5||this.x===ARENA_WIDTH-PLAYER_RADIUS-5)this.vx=0
    this.travel+=Math.abs(this.x-old)
    let struck=false
    if(this.state==='active'&&!this.hit){
      for(const z of this.zones()){
        if(Math.abs(this.x-z.x)<z.w/2+PLAYER_RADIUS&&feet<z.y+z.h&&feet+PLAYER_BODY>z.y){
          this.hit=true;struck=true;break
        }
      }
    }
    if(this.time+1e-9<this.duration)return struck
    this.time=0
    switch(this.state){
      case 'intro':case 'phase':this.begin();break
      case 'telegraph':this.state='active';this.cue='attack';break
      case 'active':
        if(!this.hit){this.completed++;this.progress++}
        this.state='recovery';break
      case 'recovery':
        this.attempt++
        if(this.progress<this.phases[this.phase].length)this.begin()
        else if(this.phase+1<this.phases.length){this.phase++;this.progress=0;this.state='phase';this.cue='phase'}
        else{this.state='victory';this.cue='bossWin'}
        break
      case 'victory':this.state='done';break
    }
    return struck
  }
}
