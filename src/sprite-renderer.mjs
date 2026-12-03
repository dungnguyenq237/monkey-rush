import {W,H,PLAYER_X} from "./core.mjs";
import {ART_WIDTH,ART_HEIGHT,ART_ANCHOR_Y,characterArt,hasArt,poseFor,POSES} from "./art.mjs";
// Only the currently selected character's four pose textures are kept in GPU memory.
export function createSpriteRenderer(gl,compile){
 const vs=compile(gl.VERTEX_SHADER,"attribute vec2 a_pos; attribute vec2 a_uv; varying vec2 v_uv; void main(){gl_Position=vec4(a_pos,0.0,1.0);v_uv=a_uv;}");
 const fs=compile(gl.FRAGMENT_SHADER,"precision mediump float; uniform sampler2D u_sprite; varying vec2 v_uv; void main(){gl_FragColor=texture2D(u_sprite,v_uv);}");
 const program=gl.createProgram();if(!program)throw new Error("Sprite program unavailable");
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||"Sprite link failed");
 const buffer=gl.createBuffer();if(!buffer)throw new Error("Sprite buffer unavailable");
 const pos=gl.getAttribLocation(program,"a_pos"),uv=gl.getAttribLocation(program,"a_uv"),sampler=gl.getUniformLocation(program,"u_sprite");
 let selected=-1,generation=0,disposed=false;
 const textures=new Map(),failed=new Set();
 const verts=new Float32Array(24);
 function release(){generation++;for(const texture of textures.values())gl.deleteTexture(texture);textures.clear();failed.clear();}
 function select(character){
  if(!hasArt()||selected===character||disposed)return;
  release();selected=character;const token=generation;
  for(const pose of POSES){
   const image=new Image();
   image.onload=()=>{
    if(disposed||token!==generation||gl.isContextLost())return;
    const texture=gl.createTexture();if(!texture)return;
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    textures.set(pose,texture);
   };
   image.onerror=()=>{if(token===generation&&!failed.has(pose)){failed.add(pose);console.warn("[Monkey Rush] Missing sprite",character,pose);}};
   image.src=characterArt(character,pose);
  }
 }
 function textureFor(run,mode){select(run.character);return textures.get(poseFor(run,mode))||textures.get("run")||textures.get("idle")||null;}
 function draw(run,mode,texture){
  if(!texture||disposed)return;
  const pose=poseFor(run,mode);
  const reduced=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bob=pose==="run"&&!reduced?Math.abs(Math.sin(run.elapsed*19))*2:0;
  const scaleY=pose==="land"?.92:1;
  const w=142,h=w*ART_HEIGHT/ART_WIDTH*scaleY,x=PLAYER_X-w*.5,y=run.foot-h*(ART_ANCHOR_Y/ART_HEIGHT)-bob;
  const l=x/W*2-1,r=(x+w)/W*2-1,t=1-y/H*2,b=1-(y+h)/H*2;
  verts.set([l,t,0,0,r,t,1,0,r,b,1,1,l,t,0,0,r,b,1,1,l,b,0,1]);
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,16,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,16,8);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(sampler,0);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.disableVertexAttribArray(pos);gl.disableVertexAttribArray(uv);
 }
 return {textureFor,draw,dispose(){disposed=true;release();gl.deleteBuffer(buffer);gl.deleteProgram(program);}};
}
