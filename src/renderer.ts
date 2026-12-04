import { jungleAtlas, jungleLife, waterfalls } from './jade.js'
import { Run } from './game.js'
import { ARENA_WIDTH, type BossEncounter } from './boss.js'
import { asset, worlds } from './worlds.js'
type Texture={id:WebGLTexture;w:number;h:number}
const vert=`attribute vec2 p,uv;attribute vec4 tint;uniform vec2 size;varying vec2 v;varying vec4 c;void main(){gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v=uv;c=tint;}`
const frag=`precision mediump float;varying vec2 v;varying vec4 c;uniform sampler2D tex;void main(){gl_FragColor=texture2D(tex,v)*c;}`
function program(gl:WebGLRenderingContext){
  const p=gl.createProgram()!
  for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]] as const){
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,src);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||'Shader failed')
    gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'WebGL link failed')
  return p
}
function paintGround(stage:number){
  const c=document.createElement('canvas');c.width=256;c.height=192
  const g=c.getContext('2d')!,w=worlds[stage]
  g.fillStyle=w.land;g.fillRect(0,0,256,192)
  let seed=stage+16
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let row=0;row<5;row++){
    for(let i=-1;i<7;i++){
      const x=i*49+(row%2)*24,y=3+row*39
      g.fillStyle='rgba(9,18,28,'+(.1+rand()*.3)+')'
      g.beginPath();g.moveTo(x,y+6);g.lineTo(x+9,y);g.lineTo(x+45,y+3);g.lineTo(x+49,y+11);g.lineTo(x+42,y+36);g.lineTo(x+8,y+40);g.lineTo(x,y+29);g.fill()
      g.strokeStyle='rgba(255,227,154,.23)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+1,y+8);g.lineTo(x+9,y+2);g.lineTo(x+41,y+4);g.stroke()
    }
  }
  g.fillStyle=w.trim;g.beginPath();g.moveTo(0,0);g.lineTo(256,0)
  for(let x=256;x>=0;x-=4)g.lineTo(x,4+rand()*6)
  g.fill()
  for(let i=0;i<95;i++){g.fillStyle=rand()>.4?'rgba(254,233,148,.55)':'rgba(51,64,26,.6)';g.fillRect(rand()*256,rand()*8,2+rand()*8,1.5)}
  const shade=g.createLinearGradient(0,0,0,192);shade.addColorStop(0,'transparent');shade.addColorStop(1,'#111f25');g.fillStyle=shade;g.fillRect(0,0,256,192)
  return c
}
export class Renderer{
  private gl:WebGLRenderingContext
  private data=new Float32Array(8*6*340)
  private used=0
  private current:Texture|null=null
  private size:WebGLUniformLocation|null
  private cache=new Map<string,Promise<Texture>>()
  private terrain=new Map<number,Texture>()
  private bg!:Texture
  private actor!:Texture
  private props!:Texture
  private jungle?:Texture
  private strideSheet?:Texture
  private guardians?:Texture
  private jade=false
  private resolution=1
  private frameCount=0
  private slowFrames=0
  private stamp=(id:number,x:number,y:number,w:number,h:number,alpha:number,tilt=0)=>{
    this.quad(this.jungle!,x-w/2,y-h/2,w,h,(id%4)/4,Math.floor(id/4)/2,.25,.5,1,1,1,alpha,tilt)
  }
  private land!:Texture
  private white:Texture
  width=960;height=540
  private buffer:WebGLBuffer
  constructor(private canvas:HTMLCanvasElement){
    const gl=canvas.getContext('webgl',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'})
    if(!gl)throw Error('Trình duyệt chưa bật WebGL. Hãy bật tăng tốc đồ họa rồi tải lại.')
    this.gl=gl
    const p=program(gl);gl.useProgram(p);this.size=gl.getUniformLocation(p,'size')
    this.buffer=gl.createBuffer()!;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW)
    for(const [name,n,offset] of [['p',2,0],['uv',2,8],['tint',4,16]] as const){
      const loc=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,32,offset)
    }
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    const c=document.createElement('canvas');c.width=c.height=1
    const g=c.getContext('2d')!;g.fillStyle='white';g.fillRect(0,0,1,1);this.white=this.upload(c)
  }
  private upload(image:HTMLImageElement|HTMLCanvasElement):Texture{
    const gl=this.gl,id=gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D,id);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR)
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
    return {id,w:image.width,h:image.height}
  }
  private load(name:string){
    if(!this.cache.has(name)){
      const job=new Promise<Texture>((resolve,reject)=>{
        const image=new Image();image.onload=()=>resolve(this.upload(image))
        image.onerror=()=>{this.cache.delete(name);reject(Error('Không tải được '+name))};image.src=asset(name)
      })
      this.cache.set(name,job)
    }return this.cache.get(name)!
  }
  async prepare(stage:number,runner:number){
    this.jade=stage===0
    this.resolution=1;this.frameCount=0;this.slowFrames=0
    if(this.jade){
      this.jungle??=this.upload(jungleAtlas())
      this.guardians??=this.upload(guardianAtlas())
      if(runner===0)this.strideSheet??=await this.load('jade-stride')
    }
    ;[this.bg,this.actor,this.props]=await Promise.all([this.load('scene-'+stage),this.load('runner-'+runner),this.load('props')])
    if(!this.terrain.has(stage))this.terrain.set(stage,this.upload(paintGround(stage)))
    this.land=this.terrain.get(stage)!
    this.resize()
  }
  trackFrame(ms:number){
    if(!this.jade||ms<=0||ms>250)return
    this.frameCount++
    if(ms>34)this.slowFrames++
    if(this.frameCount<30)return
    if(this.slowFrames>=6&&this.resolution>.45){
      this.resolution=Math.max(.45,this.resolution*.77)
      this.resize()
    }
    this.slowFrames=0;this.frameCount=0
  }
  resize(){
    const {clientWidth:w,clientHeight:h}=this.canvas
    if(!w||!h)return
    const scale=Math.min(1.6,window.devicePixelRatio||1,(this.jade?1280:1650)/Math.max(w,h))*this.resolution
    this.canvas.width=Math.round(w*scale);this.canvas.height=Math.round(h*scale)
    this.width=Math.max(610,Math.min(1250,540*w/h));this.height=this.width*h/w
    this.gl.viewport(0,0,this.canvas.width,this.canvas.height)
    this.gl.uniform2f(this.size,this.width,this.height)
  }
  private flush(){
    if(!this.used||!this.current)return
    const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,this.current.id)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data.subarray(0,this.used))
    gl.drawArrays(gl.TRIANGLES,0,this.used/8);this.used=0
  }
  private quad(t:Texture,x:number,y:number,w:number,h:number,u=0,v=0,du=1,dv=1,r=1,g=1,b=1,a=1,tilt=0,angle=0){
    if(t!==this.current||this.used+48>this.data.length){this.flush();this.current=t}
    const d=this.data,cos=angle?Math.cos(angle):1,sin=angle?Math.sin(angle):0
    for(const k of corners){
      const right=k&1,bottom=k>>1
      const dx=(right-.5)*w+(1-bottom)*tilt,dy=(bottom-.5)*h
      d[this.used++]=x+w*.5+dx*cos-dy*sin;d[this.used++]=y+h*.5+dx*sin+dy*cos
      d[this.used++]=u+du*right;d[this.used++]=v+dv*bottom
      d[this.used++]=r;d[this.used++]=g;d[this.used++]=b;d[this.used++]=a
    }
  }
  // Deform a small grid anchored at the hips. Opposite sides of the stride
  // advance and recoil out of phase, while the head and gear stay readable.
  private animatedStride(x:number,y:number,size:number,phase:number,alpha:number){
    const rows=6,cols=6,count=rows*cols*48
    if(this.current!==this.actor||this.used+count>this.data.length){this.flush();this.current=this.actor}
    const swing=Math.sin(phase),lift=Math.cos(phase)
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)for(const corner of corners){
      const u=(col+(corner&1))/cols,v=(row+(corner>>1))/rows
      const weight=Math.max(0,(v-.43)/.57),side=Math.tanh((u-.51)*7)
      const d=this.data
      d[this.used++]=x+size*(u+.12*weight*side*swing+.015*(1-v)*lift)
      d[this.used++]=y+size*(v-.06*weight*Math.max(0,side*lift))
      d[this.used++]=.25+u*.25;d[this.used++]=v
      d[this.used++]=1;d[this.used++]=1;d[this.used++]=1;d[this.used++]=alpha
    }
  }
  private prop(id:number,x:number,y:number,size:number,alpha=1,shade=1){
    this.quad(this.props,x-size/2,y-size,size,size,(id%4)/4,Math.floor(id/4)/4,.25,.25,shade,shade,shade,alpha)
  }
  private jadeActor(run:Run,runner:number,x:number,foot:number,reduced:boolean){
    const size=runner===0?104:105
    const cycle=(run.boss?.travel??run.distance)/113
    const facing=run.boss?.facing??1
    const phase=cycle*2*Math.PI
    const alpha=run.grace>0&&Math.sin(run.clock*38)>0?.55:1
    if(run.grounded&&run.landing===0){
      if(run.boss&&Math.abs(run.boss.vx)<5){
        const bob=reduced?0:Math.sin(run.clock*3)*1.5
        this.quad(this.actor,x-size/2,foot-size+3+bob,size,size,facing===1?0:.25,0,.25*facing,1,1,1,1,alpha);return
      }
      if(runner===0){
        const frame=Math.floor(cycle*32)%32
        this.quad(this.strideSheet!,x-size*.5,foot-size*.93,size,size,(frame%8+(facing===-1?1:0))/8,Math.floor(frame/8)/4,facing/8,1/4,1,1,1,alpha)
      }else this.animatedStride(x-size*.5,foot-size+2,size,reduced?0:phase,alpha)
      return
    }
    const landing=run.grounded?run.landing/.1:0
    const rise=Math.max(-1,Math.min(1,run.velocity/455))
    const stretch=reduced?1:1+Math.abs(rise)*.08-landing*.18
    let angle=reduced?0:-rise*.14
    if(!reduced&&run.jumps===2){
      const t=Math.min(1,(run.clock-run.lastJump)/.48)
      angle+=Math.PI*2*t*t*(3-2*t)
    }
    const h=size*stretch,w=size/stretch
    this.quad(this.actor,x-w/2,foot-h+3,w,h,(landing>0?.75:.5)+(facing===-1?.25:0),0,.25*facing,1,1,1,1,alpha,0,angle)
  }
  private drawGuardian(b:BossEncounter,W:number,floor:number,t:number,reduced:boolean){
    const scale=W/ARENA_WIDTH,vertical=Math.min(1,scale)
    const main=b.kind==='main',pulse=reduced?0:Math.sin(t*4),charge=b.state==='telegraph'?b.warningProgress:0
    const size=Math.min(W*.46,main?260:220),x=W*.73
    const opacity=b.state==='victory'?Math.max(0,1-b.time/1.35):1
    this.quad(this.white,0,0,W,floor,0,0,1,1,.04,.14,.12,main?.16+b.phase*.07:.1)
    const y=floor-size*.86+pulse*3
    this.quad(this.guardians!,x-size/2,y,size,size,main?.5:0,0,.5,.5,1,1,1,opacity,0,pulse*.025)
    // Separate animated limbs, glowing eyes and energy crown.
    this.quad(this.guardians!,x-size*.51,y+size*.38,size*.45,size*.45,main?.5:0,.5,.25,.5,1,1,1,opacity,0,-.18-charge*.7+pulse*.08)
    this.quad(this.guardians!,x+size*.16,y+size*.38,size*.45,size*.45,main?.5:0,.5,.25,.5,1,1,1,opacity,0,.18+charge*.7-pulse*.08)
    if(!reduced)for(let i=0;i<8;i++){
      const a=t*.7+i*Math.PI/4
      this.stamp(5,x+Math.cos(a)*size*.45,y+size*.45+Math.sin(a)*size*.35,18+charge*24,18+charge*24,.25+charge*.35)
    }
    const warning=b.state==='telegraph'
    for(const z of b.zones(warning)){
      const zx=(z.x-z.w/2)*scale,zw=z.w*scale,zy=floor-(z.y+z.h)*vertical,zh=z.h*vertical
      if(warning){
        this.quad(this.white,zx,floor-7,zw,7,0,0,1,1,1,.25,.12,.85)
        this.quad(this.white,zx,zy,zw,zh,0,0,1,1,1,.2,.08,.12+charge*.18)
      }else{
        const root=b.attack==='root'||b.attack==='storm'
        this.quad(this.white,zx,zy,zw,zh,0,0,1,1,root?.3:.95,root?.95:.61,.21,.47)
        this.quad(this.guardians!,zx,zy,zw,zh,.75,.5,.25,.5,1,1,1,.95)
      }
    }
    if(b.attack==='storm'&&(warning||b.state==='active'))this.quad(this.white,b.safeLane*200*scale,floor-5,200*scale,5,0,0,1,1,.5,1,.55,.8)
  }
  draw(run:Run,runner:number,reduced:boolean){
    const W=this.width,H=this.height,pos=run.distance,clock=run.clock
    const boss=run.boss,arenaScale=W/ARENA_WIDTH
    const playerX=boss?boss.x*arenaScale:Math.min(W*.24,238),floor=H*(W/H<1?.69:.775)
    const tileW=Math.max(W*.89,H*this.bg.w/this.bg.h)
    const shift=reduced?0:pos*.115,first=Math.floor(shift/tileW)
    for(let i=first;i<=first+2;i++)this.quad(this.bg,i*tileW-shift,0,tileW+.2,H,i%2?1:0,0,i%2?-1:1)
    this.quad(this.white,0,0,W,H,0,0,1,1,.08,.12,.14,.1)
    // Distant landmarks, a play surface, and near-camera particles scroll independently.
    const scenery=[11,11,14,13,14,13,15,12,14,13,14][run.stage]
    const travel=pos*.39
    for(let i=Math.floor(travel/470)-1;i<=(travel+W)/470+1;i++){
      const size=90+Math.abs(i*41)%63
      this.prop(scenery,i*470-travel+114,floor-10,size,.62,.77)
    }
    if(this.jade&&!reduced){
      for(let i=first;i<=first+1;i++)waterfalls(this.stamp,i*tileW-shift,tileW,H,!!(i%2),clock)
      jungleLife(this.stamp,W,H,floor,pos,clock,false)
    }
    const left=pos-playerX
    if(boss){
      for(let x=0;x<W;x+=180)this.quad(this.land,x,floor,180,Math.min(150,H-floor))
      if(H-floor>150)this.quad(this.white,0,floor+149,W,H-floor-148,0,0,1,1,.065,.12,.15,1)
      this.drawGuardian(boss,W,floor,clock,reduced)
    }
    for(const ground of boss?[]:run.ground){
      const begin=Math.max(ground.start,left),end=Math.min(ground.end,left+W)
      if(end<=begin)continue
      for(let cur=begin;cur<end-.01;){
        const u=((cur-ground.start)%180)/180
        const width=Math.min(end-cur,Math.max(.1,(1-u)*180))
        this.quad(this.land,cur-left,floor,width+.1,Math.min(150,H-floor),u,0,width/180,1)
        cur+=width
      }
      if(H-floor>150)this.quad(this.white,begin-left,floor+149,end-begin+1,H-floor-148,0,0,1,1,.065,.12,.15,1)
    }
    for(const h of boss?[]:run.hazards){
      const x=h.x-left;if(h.hit||x < -70||x>W+70)continue
      this.prop(h.kind,x,floor+2,h.kind===3?58:h.kind===1?82:61)
    }
    for(const it of boss?[]:run.items){
      const x=it.x-left;if(it.taken||x< -30||x>W+30)continue
      const bob=reduced?0:Math.sin(clock*4+it.x)*2.5
      this.prop(it.kind,x,floor-it.y+14+bob,it.kind<7?27:39)
    }
    const foot=floor-run.height*(boss?Math.min(1,arenaScale):1)
    if(run.shield||run.rage>0||run.superJump>0||run.magnet>0){
      const kind=run.shield?8:run.rage>0?7:run.magnet>0?9:10
      this.prop(kind,playerX-41,foot-55,22,.95)
    }
    const stride=Math.sin(clock*17),air=!run.grounded
    const frame=air?2:run.landing>0?3:runner===0&&stride<0?0:1
    const bob=reduced||air?0:Math.abs(stride)*3
    const size=runner===0?88:97
    if(this.jade){
      if(run.height>=0){
        const shadow=1/(1+run.height/150)
        this.quad(this.jungle!,playerX-33*shadow,floor-4,66*shadow,9,.25,.5,.25,.5,.10,.15,.12,shadow)
      }
      this.jadeActor(run,runner,playerX,foot,reduced)
      const elapsed=clock-run.lastLanding
      if(!reduced&&elapsed>=0&&elapsed<.28){
        const t=elapsed/.28
        for(let i=0;i<6;i++){
          const side=i%2===0?-1:1
          this.stamp(2,playerX+side*(12+t*(19+i*4)),floor-4-Math.sin(t*Math.PI)*(9+i*2),7,4,(1-t)*.9,side*t*8)
        }
      }
    }
    else if(runner>0&&!air&&!reduced&&run.landing<=0)this.animatedStride(playerX-size*.5,foot-size+3-bob,size,clock*17,run.grace>0&&stride>0?.5:1)
    else this.quad(this.actor,playerX-size*.50,foot-size+3-bob,size,size,frame*.25,0,.25,1,1,1,1,run.grace>0&&Math.sin(clock*38)>0?.5:1,reduced?0:air?0:stride*3.2)
    if(!reduced){
      if(!this.jade)for(let i=0;i<24;i++){
        const x=((i*197.3-pos*.72-clock*(9+i%5))%W+W)%W
        const y=(i*71.4+clock*(run.stage===10?110:9))%(floor-16)
        this.quad(this.white,x,y,run.stage===10?1.4:2+i%3,run.stage===10?9:2,0,0,1,1,1,run.stage===5?.65:.91,.62,.4)
      }
      if(run.grounded&&(!boss||Math.abs(boss.vx)>5))for(let i=0;i<5;i++){
        const f=(clock*2.6+i*.2)%1
        this.quad(this.white,playerX-22-f*36,floor-6-Math.sin(f*Math.PI)*9,6*(1-f)+1,3,0,0,1,1,.91,.84,.64,(1-f)*.48)
      }
    }
    if(this.jade&&!reduced)jungleLife(this.stamp,W,H,floor,pos,clock,true)
    const nearTravel=reduced?0:pos*1.24
    for(let i=Math.floor(nearTravel/790)-1;i<=(nearTravel+W)/790+1;i++){
      const size=Math.min(130,(H-floor)*.8)
      this.prop(scenery,i*790-nearTravel+53,H+size*.27,size,.8,.46)
    }
    this.flush()
  }
}
const corners=[0,1,2,2,1,3]


function guardianAtlas(){
  const c=document.createElement('canvas');c.width=1024;c.height=1024
  const g=c.getContext('2d')!
  function shape(points:number[][],fill:string,stroke='#102c2b',width=7){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=width;g.lineJoin='round';g.stroke()
  }
  function oval(x:number,y:number,rx:number,ry:number,fill:string,stroke='#102c2b'){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=6;g.stroke()
  }
  function cell(x:number,y:number,paint:()=>void){g.save();g.translate(x,y);paint();g.restore()}
  cell(0,0,()=>{
    // Banyan Sentinel: carved bark armour, moss mantle and amber eyes.
    shape([[85,430],[98,248],[145,196],[125,97],[205,139],[256,53],[306,139],[387,91],[367,198],[420,254],[435,430],[335,477],[256,430],[180,477]],'#694936')
    shape([[115,257],[180,180],[256,196],[333,180],[398,257],[362,383],[256,425],[148,383]],'#3e6750')
    shape([[157,201],[190,112],[231,181],[256,86],[292,181],[337,112],[361,201],[256,240]],'#8cb75b')
    shape([[164,265],[205,248],[256,269],[307,248],[348,265],[323,340],[256,365],[189,340]],'#b58b52')
    oval(206,285,23,12,'#ffdc64');oval(306,285,23,12,'#ffdc64')
    shape([[228,328],[256,305],[284,328],[256,352]],'#422e28')
    for(let i=0;i<5;i++)shape([[135+i*58,376],[148+i*58,353],[168+i*58,376],[155+i*58,402]],'#a6c67a','#294b39',4)
  })
  cell(512,0,()=>{
    // Jade Naga: serpentine temple guardian with golden crest and layered scales.
    oval(256,421,191,69,'#24675d')
    oval(285,365,127,79,'#429a7d')
    shape([[145,369],[147,220],[89,174],[135,102],[211,139],[256,57],[301,139],[377,102],[423,174],[365,220],[365,369],[256,420]],'#237568')
    shape([[110,169],[157,83],[193,138],[256,24],[319,138],[355,83],[402,169],[342,222],[256,188],[170,222]],'#e9c15c','#3f5039')
    shape([[163,197],[205,162],[256,191],[307,162],[349,197],[333,285],[256,344],[179,285]],'#84c3a0')
    shape([[184,212],[235,228],[211,249],[177,239]],'#f9ed81')
    shape([[328,212],[277,228],[301,249],[335,239]],'#f9ed81')
    shape([[206,278],[256,260],[306,278],[280,319],[231,319]],'#173d3b')
    shape([[214,279],[230,300],[237,280],[275,280],[282,300],[298,279]],'#fff1bd','#173d3b',3)
    for(let row=0;row<3;row++)for(let i=0;i<5;i++)oval(160+i*48+(row%2)*12,350+row*34,24,17,row%2?'#438d73':'#6ab99c','#245b50')
  })
  cell(0,512,()=>{shape([[48,45],[148,20],[203,112],[167,228],[75,288],[29,231],[49,158]],'#77533e');shape([[62,81],[145,56],[171,127],[123,185],[67,150]],'#92ba65');shape([[65,209],[99,187],[140,199],[163,243],[91,273]],'#b89157')})
  cell(512,512,()=>{shape([[40,48],[126,20],[213,87],[174,182],[220,235],[155,286],[78,243],[101,154]],'#3c927a');shape([[56,79],[130,39],[188,88],[143,124],[101,108]],'#e0be61');shape([[90,193],[146,172],[190,222],[151,260]],'#82c7a3')})
  cell(768,512,()=>{g.save();g.scale(.5,1);shape([[12,495],[28,205],[106,323],[155,37],[229,297],[299,110],[344,338],[452,188],[495,495]],'#bce86c','#287a5e',12);g.restore()})
  return c
}
