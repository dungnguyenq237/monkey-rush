import { W,H,GROUND,PLAYER_X,stagePalette,characterPalette } from "./core.mjs";

const rgbCache=new Map();
function rgb(hex){
 if(rgbCache.has(hex))return rgbCache.get(hex);
 const value=parseInt(hex.slice(1),16);
 const result=[((value>>16)&255)/255,((value>>8)&255)/255,(value&255)/255];
 rgbCache.set(hex,result);
 return result;
}

export function createRenderer(canvas){
 const gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"low-power",preserveDrawingBuffer:false});
 if(!gl)throw new Error("WebGL is unavailable. Enable hardware acceleration or use a compatible browser.");
 const compile=(type,source)=>{
  const shader=gl.createShader(type);
  if(!shader)throw new Error("Could not allocate shader");
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(message||"Shader compilation failed");}
  return shader;
 };
 const program=gl.createProgram();
 if(!program)throw new Error("Could not allocate program");
 const vs=compile(gl.VERTEX_SHADER,`attribute vec2 a_pos; attribute vec4 a_color; varying vec4 v_color; void main(){ gl_Position=vec4(a_pos,0.0,1.0);v_color=a_color; }`);
 const fs=compile(gl.FRAGMENT_SHADER,`precision mediump float; varying vec4 v_color; void main(){gl_FragColor=v_color;}`);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||"WebGL link failed");
 const buffer=gl.createBuffer();
 if(!buffer)throw new Error("Could not allocate vertex buffer");
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 const pos=gl.getAttribLocation(program,"a_pos"),color=gl.getAttribLocation(program,"a_color");
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(color);
 gl.vertexAttribPointer(pos,2,gl.FLOAT,false,24,0);gl.vertexAttribPointer(color,4,gl.FLOAT,false,24,8);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 let vertices=new Float32Array(32768*6),used=0;
 function vertex(x,y,c,alpha=1){
  if(used+6>vertices.length){const larger=new Float32Array(vertices.length*2);larger.set(vertices);vertices=larger;}
  const v=rgb(c);vertices[used++]=x/W*2-1;vertices[used++]=1-y/H*2;vertices[used++]=v[0];vertices[used++]=v[1];vertices[used++]=v[2];vertices[used++]=alpha;
 }
 function tri(a,b,c,col,alpha=1){vertex(a[0],a[1],col,alpha);vertex(b[0],b[1],col,alpha);vertex(c[0],c[1],col,alpha);}
 function rect(x,y,w,h,col,alpha=1){vertex(x,y,col,alpha);vertex(x+w,y,col,alpha);vertex(x+w,y+h,col,alpha);vertex(x,y,col,alpha);vertex(x+w,y+h,col,alpha);vertex(x,y+h,col,alpha);}
 function oval(x,y,rx,ry,col,alpha=1){
  for(let i=0;i<20;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10;vertex(x,y,col,alpha);vertex(x+Math.cos(a)*rx,y+Math.sin(a)*ry,col,alpha);vertex(x+Math.cos(b)*rx,y+Math.sin(b)*ry,col,alpha);}
 }
 function line(x1,y1,x2,y2,width,col){
  const length=Math.hypot(x2-x1,y2-y1)||1,dx=(y2-y1)/length*width*.5,dy=-(x2-x1)/length*width*.5;
  tri([x1+dx,y1+dy],[x2+dx,y2+dy],[x2-dx,y2-dy],col);tri([x1+dx,y1+dy],[x2-dx,y2-dy],[x1-dx,y1-dy],col);
  oval(x2,y2,width*.5,width*.5,col);
 }
 function monkey(x,foot,time,character,airborne){
  const fur="#68402f",shadow="#412b25",skin="#e9b47e",accent=characterPalette[character]||characterPalette[0];
  const swing=airborne?.58:Math.sin(time*19)*.92;
  const bob=airborne?0:Math.abs(Math.sin(time*19))*2.4;
  const y=foot-bob,hip=y-25,head=y-58;
  let tx=x-16,ty=hip-3;
  for(let i=1;i<=7;i++){const a=i/7, nx=x-16-23*a,ny=hip-3-24*Math.sin(a*Math.PI*.85);line(tx,ty,nx,ny,5,fur);tx=nx;ty=ny;}
  line(x-7,hip,x-11-swing*15,y-4,9,shadow);
  line(x+5,hip,x+8+swing*15,y-3,9,fur);
  oval(x-11-swing*15,y-3,8,4,shadow);oval(x+8+swing*15,y-3,8,4,fur);
  oval(x,hip-9,17,20,fur);oval(x+6,hip-8,9,13,skin);
  line(x+3,hip-21,x+11-swing*13,hip+1,8,fur);
  oval(x+11-swing*13,hip+1,4.8,4.8,skin);
  oval(x-18,head,8.5,9.5,fur);oval(x+16,head-1,8,9,fur);oval(x-18,head,4.5,5,skin);
  oval(x,head,20,19,fur);oval(x+6,head+3,14,13,skin);
  oval(x+8,head-4,4,5,"#fff8e5");oval(x+10,head-4,2.3,3,"#211b21");
  oval(x+17,head+4,2.5,2.2,shadow);line(x+8,head+10,x+14,head+9,1.6,shadow);
  rect(x-14,head+14,27,6,accent);tri([x-10,head+17],[x-28,head+11+swing*4],[x-22,head+26],accent);
  if(character>0){oval(x-7,head-18,9,3,accent);oval(x-5,hip-8,4,4,accent);}
 }
 function draw(run){
  const bounds=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.75);
  const width=Math.max(1,Math.round(bounds.width*dpr)),height=Math.max(1,Math.round(bounds.height*dpr));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  gl.viewport(0,0,width,height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  used=0;
  const [sky,mid,far,light,ground,accent]=stagePalette[run.stage];
  rect(0,0,W,H,sky);
  oval(760,116,55,55,light,.92);
  for(let layer=0;layer<2;layer++){
   const spacing=230+layer*64,offset=(run.distance*(layer===0?.16:.32))%spacing;
   for(let i=-1;i<Math.ceil(W/spacing)+2;i++){
    const x=i*spacing-offset,peak=170+layer*75+(i%2===0?0:22);
    tri([x-90,GROUND],[x+spacing*.52,peak],[x+spacing+115,GROUND],layer===0?far:mid,layer===0?.68:.86);
   }
  }
  for(let i=-1;i<11;i++){
   const x=i*122-(run.distance*.58)%122;
   rect(x+9,GROUND-92,11,92,ground,.65);
   oval(x+14,GROUND-96,35,26,mid);oval(x+35,GROUND-76,23,20,mid);
  }
  rect(0,GROUND,W,H-GROUND,ground);rect(0,GROUND,W,5,accent);
  for(let i=-1;i<17;i++){const x=i*64-run.distance%64;rect(x,GROUND+22,36,2,accent,.18);}
  for(const p of run.pickups){const x=p.x-run.distance;if(p.collected||x<-20||x>W+20)continue;oval(x,p.y,11,11,"#6c4827");oval(x,p.y,9,9,"#f8c85b");oval(x-2,p.y-2,3,5,"#fff0b6");}
  for(const o of run.obstacles){const x=o.x-run.distance,y=GROUND-o.height;if(x+o.width<0||x>W)continue;rect(x,y,o.width,o.height,ground);rect(x+4,y+5,o.width-8,o.height-5,mid);rect(x,y,o.width,5,accent);rect(x+7,y+12,5,Math.max(0,o.height-18),far,.55);}
  if(Number.isFinite(run.goal)){const fx=run.goal+PLAYER_X-run.distance;if(fx<W+80){rect(fx,GROUND-130,5,130,light);tri([fx+5,GROUND-130],[fx+55,GROUND-110],[fx+5,GROUND-90],accent);}}
  oval(PLAYER_X,GROUND+4,25,6,"#000000",.24);
  monkey(PLAYER_X,run.foot,run.elapsed,run.character,run.foot<GROUND-1);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,used),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,used/6);
 }
 function dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);}
 return {draw,dispose};
}
