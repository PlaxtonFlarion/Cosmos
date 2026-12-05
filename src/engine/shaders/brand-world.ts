import {radianceGLSL} from './radiance';
/** 一次屏幕空间绘制呈现六种独立宇宙环境；不使用纹理、后处理或多渲染目标。 */
export const worldVertex = `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,0.999,1.0);
}
`;
export const worldFragment = `
${radianceGLSL}
uniform float uMode;
uniform float uNextMode;
uniform float uTransition;
uniform vec3 uNextAccent;
uniform vec3 uNextTint;
uniform vec4 uRig;
uniform float uProgress;
uniform float uAspect;
uniform vec2 uLook;
uniform vec4 uForm;
uniform vec4 uNextForm;
uniform vec4 uDimension;
uniform vec4 uLayerSpace;
uniform vec4 uTraversal;
uniform vec4 uFraming;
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
  // 密度随尺度连续改变，像素导数抑制远域星点闪烁。
  float aa=clamp(fwidth(d),.002,.12);
  float core=1.0-smoothstep(.025,.115+aa,d);
  return core*core*step(.84,n)*(.3+.7*n);
}
float glow(float d,float width){
  return exp(-abs(d)/width);
}
vec3 pattern(float mode,vec2 q,float progress,vec4 form,vec3 accent,out vec3 spectral){
  q/=form.x;
  float relief=0.0;
  float r=length(q);
  float angle=atan(q.y,q.x+0.0001);
  float field=0.0,detail=0.0;
  spectral=accent;
  if(mode<.5){
    // 引力：倾斜吸积盘与双螺旋尘带，中央留出暗核。
    vec2 disk=vec2(q.x+q.y*.28,q.y*2.0-q.x*.34);
    float rad=length(disk);
    float a=atan(disk.y,disk.x+.0001);
    float arms=pow(.5+.5*cos(2.0*a-rad*8.5+progress*1.9),3.0);
    field=glow(rad-.79,.22)*(.22+.78*arms)*smoothstep(.12,.45,rad);
    detail=glow(rad-1.09,.035)*(.18+.82*arms);
    // 偏心吸积地层：暗核之外形成有厚度的弧形地貌。
    float strata=rad+.10*sin(a*2.0-progress*2.0);
    relief=smoothstep(.54,.70,strata)*(1.0-smoothstep(1.28,1.65,strata))*(.25+.75*arms);
    relief*=.55+.45*cos(strata*16.0-form.y*4.0);
  }else if(mode<1.5){
    // 光：扇面光谱及斜向焦散条带，形成真正不同的光场布局。
    float x=q.x+1.35;
    float spread=.09+max(0.0,x)*(.22+.12*progress);
    float fan=1.0-smoothstep(spread*.2,spread,abs(q.y+.24*q.x));
    float ray=sin((q.y+.24*q.x)*23.0/(.45+x*x*.18)+progress*2.4);
    field=fan*(.48+.38*pow(.5+.5*ray,5.0))*glow(q.x,.94);
    detail=fan*pow(.5+.5*ray,12.0);
    spectral=mix(accent,vec3(.27,.47,.92),smoothstep(-.3,.35,q.y+.22*q.x));
    // 光之海：尺度分层的棱晶截面，与扇面色散场相交。
    vec2 cell=abs(fract(vec2(q.x+.36*q.y,q.y)*vec2(2.4,1.8)+.5)-.5);
    float facet=max(cell.x*.9+cell.y*.5,cell.y);
    relief=(1.0-smoothstep(.28,.46,facet))*smoothstep(.08,.40,abs(q.y))*fan*(.4+.6*form.y);
  }else if(mode<2.5){
    // 时间：多重斜置光学切片，间隔随进度收紧。
    vec2 s=vec2(q.x+.38*q.y,q.y-.15*q.x);
    float slots=abs(fract((s.x+progress*.16)*(3.3+progress*1.2))-.5);
    field=glow(slots,.13)*exp(-s.y*s.y*2.3)*glow(s.x,1.0);
    detail=glow(slots,.025)*exp(-s.y*s.y*3.8);
    // 连续时窗：斜置、嵌套的实心层面，沿时间轴展开。
    float slab=max(slots*2.4,abs(s.y+sin(s.x*2.0)*.12)/( .52+form.y*.28));
    relief=(1.0-smoothstep(.72,.92,slab))*(.3+.7*glow(slots,.22))*glow(s.x,1.35);
  }else if(mode<3.5){
    // 空间：两组弯曲织纹互相穿越，渐进形成连续表面。
    vec2 w=q+vec2(sin(q.y*3.8+progress*1.7),sin(q.x*3.2-progress*1.5))*.15;
    float a=glow(abs(fract(w.x*4.4)-.5),.065);
    float b=glow(abs(fract(w.y*4.4)-.5),.065);
    field=(a+b)*.30*exp(-r*r*.9);
    detail=a*b*exp(-r*r*1.4);
    // 折叠维度：弯曲的交错宽织带，而非单纯发光网格。
    float warp=sin(w.x*13.8),weft=sin(w.y*13.8);
    relief=(smoothstep(.10,.72,abs(warp))*smoothstep(.05,.65,abs(weft)))*exp(-r*r*.58);
    relief*=.40+.60*smoothstep(-.3,.3,warp*weft+form.y-.4);
  }else if(mode<4.5){
    // 意识：三个信号分支围绕中央留白，避免具象脑部图形。
    float branch=pow(.5+.5*cos(angle*3.0+r*1.8-progress*.9),10.0);
    field=branch*glow(r-.78,.52)*smoothstep(.14,.48,r);
    detail=branch*glow(r-.95,.045);
    // 可能性穹室：七向腔体从中心生成，外缘沿决策方向偏转。
    float chamber=r*(.83+.17*cos(angle*7.0-progress));
    relief=smoothstep(.35,.55,chamber)*(1.0-smoothstep(.98,1.34,chamber));
    relief*=.28+.72*pow(.5+.5*cos(angle*7.0-r*2.2+form.y*2.0),2.0);
  }else{
    // 连接：两座独立星云和一条逐渐建立的窄桥。
    float a=length((q-vec2(-.64,.15))*vec2(1,1.5));
    float b=length((q-vec2(.64,-.15))*vec2(1,1.5));
    float bridge=glow(q.y+.23*q.x,.045+.07*progress)*(1.0-smoothstep(.38,.9,abs(q.x)));
    field=glow(a-.25,.28)*.7+glow(b-.25,.28)*.7+bridge*.48*progress;
    detail=glow(a-.43,.025)*.4+glow(b-.43,.025)*.4+bridge*progress;
    // 双星领地：独立环状壳层与连接面，连通后才生成桥面。
    float shell=glow(a-.61,.17)+glow(b-.61,.17);
    float deck=glow(q.y+.23*q.x,.19)*(1.0-smoothstep(.52,.86,abs(q.x)));
    relief=shell*.58+deck*form.y*progress*.45;
  }
  return vec3(field,detail,relief*form.z*form.w);
}
void main(){
  vec2 uv=vUv*2.0-1.0;
  vec2 q=(uv-uFraming.xy)*vec2(max(1.0,uAspect),max(1.0,1.0/uAspect))/uDimension.w;
  q+=uLook*vec2(.10,-.08);
  // 真实相机方位驱动屏幕空间天幕的远近视差；不伪造额外几何层。
  float bank=uTraversal.z,c=cos(bank),s=sin(bank);
  q=mat2(c,-s,s,c)*q;
  vec2 drift=normalize(cameraPosition).xy;
  vec3 spectral;
  vec3 shape=pattern(uMode,q,uProgress,uForm,uAccent,spectral);
  if(uTransition>0.0){
    vec3 other;
    vec3 target=pattern(uNextMode,q,1.0,uNextForm,uNextAccent,other);
    shape=mix(shape,target,uTransition);
    spectral=mix(spectral,other,uTransition);
  }
  float field=shape.x,detail=shape.y;
  vec3 tint=mix(uTint,uNextTint,uTransition);
  vec3 accent=mix(uAccent,uNextAccent,uTransition);
  // 同一主光方向投影到环境光幕，软光范围随补光强度改变。
  float wash=exp(-dot(q-uRig.xy*.65,q-uRig.xy*.65)*1.8);
  // 逆投影的远近层坐标采用不同视差，保持中景品牌光场的构图。
  vec2 farQ=q*(1.0+(uDepth.x-1.0)*uLayerSpace.x)-uLook*vec2(.078,-.06)*uLayerSpace.w+drift*.32;
  vec2 nearQ=q*max(.3,1.0+(uDepth.y-1.0)*uLayerSpace.x)+uLook*vec2(.13,-.10)*uLayerSpace.w-drift*.24;
  float farCloud=noise(farQ*3.4*uLayerSpace.y+vec2(uProgress*.21,0.0));
  float nearCloud=noise(nearQ*8.1*uLayerSpace.z);
  float distantWeight=.42+.30*uDimension.x-.18*uDimension.z;
  float cloud=mix(nearCloud,farCloud,distantWeight);
  // 非射线步进的解析雾层；以各章光场作为散射源，避免额外全屏通道。
  float veil=1.0-exp(-uCinema.y*(.18+cloud*.82)*max(0.0,field)*(.72+.56*uRadiance.z));
  float halation=1.0-exp(-uCinema.z*max(0.0,field+detail*.25)*(.86+.28*uRadiance.z));
  float farStars=star(farQ,29.0*uLayerSpace.y)*(.28+.32*uDimension.x);
  float nearStars=star(nearQ+13.0,16.0*uLayerSpace.z)*(.42+.32*uDimension.z);
  // 远处柔雾与近处细纤维使用现有两次噪声采样；前景密度调制中景散射。
  float filament=smoothstep(.42,.86,nearCloud);
  float depthVeil=veil*(.35+.65*farCloud)*uDepth.z;
  // 主体留白随真实偏轴取景移动；光幕只在中景边缘逐渐显现。
  float surround=smoothstep(.32,1.02,length(q*vec2(.95,1.15)));
  float scatterBand=halation*filament*uDepth.z*uDepth.w*mix(.45,1.0,surround);
  float curtain=filament*surround*wash*uFraming.w;
  float distantAir=farCloud*(1.0-uFraming.z*.35);
  float vignette=1.0-smoothstep(.58,1.42,length(uv*vec2(.93,.98)));
  float fade=(1.0-smoothstep(.74,1.0,abs(uv.x)))*(1.0-smoothstep(.73,1.0,abs(uv.y)));
  vec3 color=vec3(.006,.010,.022);
  color+=spectral*field*(.025+.08*cloud)+tint*detail*.037;
  // 场域实体色面保留中央主雕塑留白，避免遮盖主体及提高全屏亮度。
  color+=mix(spectral,tint,.46)*shape.z*(.08+.12*farCloud)*surround*(.72+.28*uDimension.y);
  color+=accent*distantAir*.012*vignette+tint*(farStars*(1.0-uFraming.z*.30)+nearStars)*.22;
  vec3 spectrum=radianceSpectrum(clamp(length(q)*.45,0.0,1.0),.45);
  color+=spectral*veil*.15+mix(spectral,tint,.36)*spectrum*halation*.085;
  color+=mix(spectral,tint,.24)*depthVeil*.11+mix(tint,vec3(.88,.94,1.0),.34)*scatterBand*.065;
  color+=mix(accent,tint,.35)*wash*(.025+.055*uRig.w);
  color+=mix(spectral,tint,.55)*curtain*(.032+.032*uDimension.z);
  // 航行时外围解析光迹随推拉幅度出现，中心保留雕塑；端点及手动观察归零。
  float flightLine=pow(.5+.5*cos(atan(q.y,q.x+.0001)*11.0+length(q)*2.4),7.0);
  color+=mix(spectral,tint,.48)*flightLine*surround*uTraversal.w*.16;
  color*=uCinema.x;
  color=radianceTone(color,1.0);
  float alpha=fade*(.45+.48*vignette);
  gl_FragColor=vec4(color,alpha);
  #include <colorspace_fragment>
  // 画布由浏览器按预乘 Alpha 合成；边缘自然融入底层静态背景。
  gl_FragColor.rgb*=gl_FragColor.a;
}
`;

/** 前景星尘是真实三维点，深度测试由 WebGL 负责；软边与离焦仅为光学近似。 */
export const cinemaDustVertex = `
uniform vec4 uDimension;
uniform float uRatio;
uniform vec4 uDimensionLens;
uniform float uDistance;
uniform vec4 uCinema;
uniform vec4 uFraming;
attribute float aLight;
attribute float aEnergy;
varying float vLight;
varying float vBlur;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.0);
  float distance=max(.5,-view.z);
  // 使用环境焦域而非主雕塑焦平面；真实相机空间深度决定软边散景。
  vBlur=clamp(abs(distance-uDimensionLens.x)*uDimensionLens.y*.72*uFraming.z*uCinema.w,0.0,1.0);
  vLight=aLight*(.68+.52*aEnergy);
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp((1.5+aLight*2.2+aEnergy*1.1+vBlur*8.0)*uRatio*uDistance/distance*(.85+.30*uDimension.z),1.0,14.0);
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
  float alpha=(halo*.58+core*.42)*vLight*(1.0-vBlur*.78)*uCinema.z*.65;
  gl_FragColor=vec4(mix(uTint,vec3(.91,.96,1.0),core*.65),alpha);
  #include <colorspace_fragment>
}
`;

/** 共享实体场域材质：分面法线、薄边高光与真实深度测试，不使用贴图。 */
export const structureVertex = `
attribute float aAcross;
attribute float aStrength;
attribute float aEnergy;
varying vec3 vPosition;
varying vec3 vView;
varying vec3 vField;
varying vec4 vClip;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.0);
  vPosition=position;vView=view.xyz;vField=vec3(aAcross,aStrength,aEnergy);
  vClip=projectionMatrix*view;
  gl_Position=vClip;
}
`;
export const structureFragment = `
${radianceGLSL}
uniform vec3 uTint;
uniform vec4 uRig;
uniform vec4 uCinema;
uniform vec4 uProtection;
uniform vec4 uArchitecture;
uniform vec4 uDimensionLens;
uniform vec4 uDimension;
uniform float uProgress;
varying vec3 vPosition;
varying vec3 vView;
varying vec3 vField;
varying vec4 vClip;
void main(){
  if(vField.y<.002)discard;
  vec3 normal=cross(dFdx(vView),dFdy(vView));
  normal/=max(length(normal),.00001);
  float light=abs(dot(normal,uRig.xyz));
  // 既有跨截面坐标同时区分边缘与脊线，分面法线提供真实的亮暗材质。
  float edge=pow(abs(vField.x*2.0-1.0),8.0);
  float ridge=pow(1.0-abs(vField.x*2.0-1.0),12.0);
  float facing=clamp(abs(dot(normal,normalize(-vView))),0.0,1.0);
  float grazing=pow(1.0-facing,3.0);
  // 透视校正后的屏幕坐标，保护区随偏轴取景及观察缩放同步移动。
  vec2 screen=vClip.xy/max(.0001,vClip.w);
  float radius=length((screen-uProtection.xy)/uProtection.zw);
  float clear=smoothstep(.68,1.35,radius);
  float protection=mix(1.0,.10+.90*clear,.40+.60*smoothstep(.27,.66,uProgress));
  // 解析微表面加工纹，远景以导数衰减，避免高频细节闪烁。
  float phase=dot(vPosition,vec3(.72,.48,.35))*uArchitecture.x;
  float grain=.5+.5*cos(phase);
  // 同一焦域控制建筑加工纹、边缘能量与远景清晰度；不使用全屏模糊通道。
  float focusWeight=1.0-smoothstep(.35,1.65,abs(-vView.z-uDimensionLens.x)*uDimensionLens.y);
  float fine=(1.0-smoothstep(.35,2.4,fwidth(phase)))*(.26+.74*focusWeight);
  float finish=1.0-(1.0-grain)*uArchitecture.y*fine*(.24+.20*uDimension.z);
  float shine=pow(light,2.0+8.0*uArchitecture.z);
  // 能量沿真实截面插值，不透过未建立的段；脊线与对应信标共享节点值。
  float charge=pow(clamp(vField.z,0.0,1.0),1.7);
  float pulse=charge*(.12+.44*ridge+.24*edge)*(.65+.35*uDimension.y)*(.48+.52*focusWeight);
  float alpha=vField.y*(.05+.12*light+.12*edge+.045*ridge+pulse*.12)*protection*uArchitecture.w*(.70+.30*uDimension.y)*(.60+.40*focusWeight);
  vec3 color=mix(uTint,vec3(.78,.88,1.0),clamp(edge*.34+ridge*.16+grazing*.22+shine*uArchitecture.z*.24+pulse*.32,0.0,.85))*(.34+.66*light+pulse*.24)*finish*uCinema.x;
  color+=radianceSpectrum(facing,.45)*radianceFresnel(facing,uRadiance.x)*(.08+.10*ridge);
  gl_FragColor=vec4(radianceTone(color,.80),alpha);
  #include <colorspace_fragment>
}
`;
