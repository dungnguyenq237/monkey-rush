// Coordinates in the painting stay stable across camera cuts and aspect ratios.
export function coverLandscape(viewW, viewH, imageW, imageH, distance) {
    const zoom = Math.max(viewW / imageW, viewH / imageH) * 1.09;
    const u = viewW / (imageW * zoom), v = viewH / (imageH * zoom);
    // Bounded travel never reveals an outside edge, including on long expeditions.
    const pan = .5 + .36 * Math.sin(distance / 4800);
    return { x: (1 - u) * pan, y: (1 - v) * .43, w: u, h: v };
}
// The material masks are evaluated on the original painting. Moving reflections,
// hot rock and foliage follow the painted features even while the camera pans.
export const backdropFragment = `
precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform float clock,world;
uniform vec3 atmosphere;
void main(){
  vec3 paint=texture2D(tex,v).rgb;
  float luma=dot(paint,vec3(.299,.587,.114));
  float sky=1.-smoothstep(.16,.65,v.y);
  float ground=smoothstep(.36,.82,v.y);
  float bright=smoothstep(.42,.85,luma);
  float wind=sin(v.x*29.+v.y*11.+clock*1.23)+.45*sin(v.x*43.-clock*1.87);
  float ripple=sin(v.y*151.+clock*2.9+v.x*13.)+.45*sin(v.y*238.-clock*3.4);
  vec2 motion=vec2(.0016*wind*sky,0.);
  vec3 light=vec3(0.);
  if(world==2.||world==4.){
    float fire=smoothstep(.07,.45,paint.r-paint.b)*(.3+.7*bright);
    motion.x+=.0028*wind*(.3+fire);
    motion.y+=.0019*sin(v.x*48.-clock*2.3)*fire;
    light+=vec3(.13,.053,.012)*fire*(.5+.5*sin(clock*2.8+v.y*33.+wind));
  }else if(world==3.||world==9.){
    float water=smoothstep(.54,.81,v.y);
    motion.x+=ripple*.0027*water;
    light+=atmosphere*.089*bright*water*(.5+.5*ripple/1.45);
    motion.y+=.0014*wind*(1.-water)*bright;
  }else if(world==1.||world==5.){
    float leaves=world==1.?smoothstep(.01,.18,paint.g-paint.r):smoothstep(.04,.34,paint.r-paint.g);
    motion+=vec2(.0027*wind,.0018*cos(v.y*31.+clock*1.4))*leaves;
    motion.y+=.0022*sin(v.y*88.-clock*3.1)*ground*bright;
  }else if(world==6.||world==7.){
    float drift=.5+.5*sin(v.x*9.+v.y*18.-clock*.64+wind*.23);
    motion.x+=wind*(world==7.?ground:sky)*.0028;
    light+=atmosphere*.095*drift*(world==7.?ground:bright);
  }else if(world==8.){
    float core=smoothstep(.1,.48,paint.g-paint.r);
    light+=atmosphere*core*(.08+.075*sin(clock*2.6-length(v-vec2(.66,.47))*27.));
    motion.x+=ripple*.0019*ground;
  }else{
    float storm=pow(max(0.,sin(clock*.91+sin(clock*.58)*1.2)),12.);
    light+=vec3(.14,.17,.24)*storm*(sky*.65+bright);
    motion.x+=wind*.0023*sky;
  }
  gl_FragColor=vec4(texture2D(tex,clamp(v+motion,.001,.999)).rgb+light,1.);
}`;
