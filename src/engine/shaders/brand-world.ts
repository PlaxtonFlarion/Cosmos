/** 一次屏幕空间绘制呈现六种独立宇宙环境；不使用纹理、后处理或多渲染目标。 */
export const worldVertex = `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,0.999,1.0);
}
`;
export const worldFragment = `
uniform float uMode;
uniform float uProgress;
uniform float uAspect;
uniform vec2 uLook;
uniform vec4 uDepth;
uniform vec3 uTint;
uniform vec3 uAccent;
uniform vec4 uCinema;
varying vec2 vUv;

float hash(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float star(vec2 p,float density){
  vec2 grid=p*density;
  vec2 cell=floor(grid);
  float n=hash(cell);
  vec2 center=vec2(hash(cell+7.1),hash(cell+21.6))*.64+.18;
  float d=length(fract(grid)-center);
  float core=1.0-smoothstep(.025,.115,d);
  return core*core*step(.84,n)*(.3+.7*n);
}
float glow(float d,float width){
  return exp(-abs(d)/width);
}
void main(){
  vec2 uv=vUv*2.0-1.0;
  vec2 q=uv*vec2(max(1.0,uAspect),max(1.0,1.0/uAspect));
  q+=uLook*vec2(.10,-.08);
  float r=length(q);
  float angle=atan(q.y,q.x+0.0001);
  float field=0.0,detail=0.0;
  vec3 spectral=uAccent;
  if(uMode<.5){
    // 引力：倾斜吸积盘与双螺旋尘带，中央留出暗核。
    vec2 disk=vec2(q.x+q.y*.28,q.y*2.0-q.x*.34);
    float rad=length(disk);
    float a=atan(disk.y,disk.x+.0001);
    float arms=pow(.5+.5*cos(2.0*a-rad*8.5+uProgress*1.9),3.0);
    field=glow(rad-.79,.22)*(.22+.78*arms)*smoothstep(.12,.45,rad);
    detail=glow(rad-1.09,.035)*(.18+.82*arms);
  }else if(uMode<1.5){
    // 光：扇面光谱及斜向焦散条带，形成真正不同的光场布局。
    float x=q.x+1.35;
    float spread=.09+max(0.0,x)*(.22+.12*uProgress);
    float fan=1.0-smoothstep(spread*.2,spread,abs(q.y+.24*q.x));
    float ray=sin((q.y+.24*q.x)*23.0/(.45+x*x*.18)+uProgress*2.4);
    field=fan*(.48+.38*pow(.5+.5*ray,5.0))*glow(q.x,.94);
    detail=fan*pow(.5+.5*ray,12.0);
    spectral=mix(uAccent,vec3(.27,.47,.92),smoothstep(-.3,.35,q.y+.22*q.x));
  }else if(uMode<2.5){
    // 时间：多重斜置光学切片，间隔随进度收紧。
    vec2 s=vec2(q.x+.38*q.y,q.y-.15*q.x);
    float slots=abs(fract((s.x+uProgress*.16)*(3.3+uProgress*1.2))-.5);
    field=glow(slots,.13)*exp(-s.y*s.y*2.3)*glow(s.x,1.0);
    detail=glow(slots,.025)*exp(-s.y*s.y*3.8);
  }else if(uMode<3.5){
    // 空间：两组弯曲织纹互相穿越，渐进形成连续表面。
    vec2 w=q+vec2(sin(q.y*3.8+uProgress*1.7),sin(q.x*3.2-uProgress*1.5))*.15;
    float a=glow(abs(fract(w.x*4.4)-.5),.065);
    float b=glow(abs(fract(w.y*4.4)-.5),.065);
    field=(a+b)*.30*exp(-r*r*.9);
    detail=a*b*exp(-r*r*1.4);
  }else if(uMode<4.5){
    // 意识：三个信号分支围绕中央留白，避免具象脑部图形。
    float branch=pow(.5+.5*cos(angle*3.0+r*1.8-uProgress*.9),10.0);
    field=branch*glow(r-.78,.52)*smoothstep(.14,.48,r);
    detail=branch*glow(r-.95,.045);
  }else{
    // 连接：两座独立星云和一条逐渐建立的窄桥。
    float a=length((q-vec2(-.64,.15))*vec2(1,1.5));
    float b=length((q-vec2(.64,-.15))*vec2(1,1.5));
    float bridge=glow(q.y+.23*q.x,.045+.07*uProgress)*(1.0-smoothstep(.38,.9,abs(q.x)));
    field=glow(a-.25,.28)*.7+glow(b-.25,.28)*.7+bridge*.48*uProgress;
    detail=glow(a-.43,.025)*.4+glow(b-.43,.025)*.4+bridge*uProgress;
  }
  // 逆投影的远近层坐标采用不同视差，保持中景品牌光场的构图。
  vec2 farQ=q*uDepth.x-uLook*vec2(.078,-.06);
  vec2 nearQ=q*uDepth.y+uLook*vec2(.13,-.10);
  float farCloud=noise(farQ*3.4+vec2(uProgress*.21,0.0));
  float nearCloud=noise(nearQ*8.1);
  float cloud=farCloud*.62+nearCloud*.38;
  // 非射线步进的解析雾层；以各章光场作为散射源，避免额外全屏通道。
  float veil=1.0-exp(-uCinema.y*(.18+cloud*.82)*max(0.0,field));
  float halation=1.0-exp(-uCinema.z*max(0.0,field+detail*.25));
  float farStars=star(farQ,29.0)*.40;
  float nearStars=star(nearQ+13.0,16.0)*.74;
  // 远处柔雾与近处细纤维使用现有两次噪声采样；前景密度调制中景散射。
  float filament=smoothstep(.42,.86,nearCloud);
  float depthVeil=veil*(.35+.65*farCloud)*uDepth.z;
  float scatterBand=halation*filament*uDepth.z*uDepth.w;
  float vignette=1.0-smoothstep(.58,1.42,length(uv*vec2(.93,.98)));
  float fade=(1.0-smoothstep(.74,1.0,abs(uv.x)))*(1.0-smoothstep(.73,1.0,abs(uv.y)));
  vec3 color=vec3(.006,.010,.022);
  color+=spectral*field*(.025+.08*cloud)+uTint*detail*.037;
  color+=uAccent*cloud*.009*vignette+uTint*(farStars+nearStars)*.22;
  color+=spectral*veil*.15+mix(spectral,uTint,.36)*halation*.085;
  color+=mix(spectral,uTint,.24)*depthVeil*.11+mix(uTint,vec3(.88,.94,1.0),.34)*scatterBand*.065;
  color*=uCinema.x;
  color=color/(1.0+color*.36);
  float alpha=fade*(.45+.48*vignette);
  gl_FragColor=vec4(color,alpha);
  #include <colorspace_fragment>
  // 画布由浏览器按预乘 Alpha 合成；边缘自然融入底层静态背景。
  gl_FragColor.rgb*=gl_FragColor.a;
}
`;

/** 前景星尘是真实三维点，深度测试由 WebGL 负责；软边与离焦仅为光学近似。 */
export const cinemaDustVertex = `
uniform float uRatio;
uniform float uFocus;
uniform float uDistance;
uniform vec4 uCinema;
attribute float aLight;
varying float vLight;
varying float vBlur;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.0);
  float distance=max(.5,-view.z);
  vBlur=clamp(abs(distance-uFocus)*uCinema.w*.72,0.0,1.0);
  vLight=aLight;
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp((1.5+aLight*2.2+vBlur*6.0)*uRatio*uDistance/distance,1.0,14.0);
}
`;
export const cinemaDustFragment = `
uniform vec3 uTint;
uniform vec4 uCinema;
varying float vLight;
varying float vBlur;
void main(){
  float r=length(gl_PointCoord-.5)*2.0;
  float halo=exp(-r*r*4.8)*(1.0-smoothstep(.65,1.0,r));
  float core=1.0-smoothstep(.04,.3+vBlur*.22,r);
  float alpha=(halo*.58+core*.42)*vLight*(1.0-vBlur*.65)*uCinema.z*.65;
  gl_FragColor=vec4(mix(uTint,vec3(.91,.96,1.0),core*.65),alpha);
  #include <colorspace_fragment>
}
`;
