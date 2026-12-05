import {radianceGLSL} from './radiance';
/** 程序化摄影棚反射：宽软光源、冷暖反射条带及 Fresnel 边缘。并非光线追踪折射。 */
export const brandVertex = `
varying vec3 vNormal;
varying vec3 vEye;
attribute float aBirth;
attribute float aFinish;
attribute vec3 aWarp;
attribute vec3 aWarpNormal;
attribute vec3 aGenerated;
attribute vec3 aGeneratedNormal;
uniform float uDeformation;
uniform float uGeneration;
uniform vec4 uSurface;
varying vec3 vGrainAxis;
varying float vBirth;
varying float vFinish;
varying vec3 vLocal;
void main() {
  vBirth=aBirth;vFinish=aFinish;
  // normalized SHORT 位移范围为 ±0.5，法线范围为 ±1。
  vec3 warped=position+(aWarp*uDeformation+aGenerated*uGeneration)*0.5;
  vec4 view = modelViewMatrix * vec4(warped, 1.0);
  vNormal = normalize(normalMatrix * normalize(normal*(1.0-uDeformation-uGeneration)+aWarpNormal*uDeformation+aGeneratedNormal*uGeneration));
  vEye = -view.xyz;
  vLocal = position;
  // 加工方向从局部空间变换到观察空间，与反射方向使用同一基底。
  vGrainAxis=(modelViewMatrix*vec4(cos(uSurface.y),sin(uSurface.y),.43,0.0)).xyz;
  gl_Position = projectionMatrix * view;
}
`;
export const brandFragment = `
${radianceGLSL}
uniform vec3 uTint;
uniform float uGlass;
uniform float uFormation;
uniform vec3 uAccent;
uniform vec3 uKey;
uniform float uFill;
uniform float uRoughness;
uniform float uBrush;
uniform float uFilm;
uniform vec4 uSurface;
uniform vec4 uLife;
uniform vec4 uCinema;
uniform float uFocus;
uniform float uAperture;
varying vec3 vNormal;
varying vec3 vEye;
varying vec3 vGrainAxis;
varying float vBirth;
varying float vFinish;
varying vec3 vLocal;
void main() {
  // 表面出生相位以真实插值推进，不透明片段仍参加深度测试。
  float frontier=uFormation-vBirth;
  // 在 discard 前计算屏幕导数，避免片段分支导致未定义导数。
  float edgeWidth=clamp(fwidth(vBirth)*1.5,.012,.045);
  // 局部坐标使纹理随表面形变，像素导数限制高频混叠。
  vec2 axis=vec2(cos(uSurface.y),sin(uSurface.y));
  float grainPhase=dot(vLocal.xy,axis)*uSurface.x+vLocal.z*uSurface.x*.43;
  float grainAA=1.0-smoothstep(.35,2.4,fwidth(grainPhase));
  float finish=clamp(vFinish,0.0,1.0);
  float finishEdge=smoothstep(.08,.48,fwidth(finish));
  // 能量沿已存在的连续出生坐标传播，导数抑制远景条带混叠。
  float lifePhase=6.2831853*(vBirth*uLife.z-uLife.x*uLife.w);
  float lifeAA=1.0-smoothstep(.45,2.8,fwidth(lifePhase));
  float lifeWave=pow(max(0.0,cos(lifePhase)),8.0)*uLife.y*lifeAA;
  if(frontier<0.0) discard;
  float unfinished=1.0-smoothstep(.90,1.0,uFormation);
  float birthEdge=(1.0-smoothstep(0.0,edgeWidth,frontier))*unfinished;
  float anneal=(1.0-smoothstep(edgeWidth,.11,frontier))*unfinished;
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 eye = normalize(vEye);
  vec3 r = reflect(-eye, n);
  float facing=clamp(abs(dot(n,eye)),0.0,1.0);
  float fresnel=pow(1.0-facing,3.0);
  float reflectance=radianceFresnel(facing,mix(uRadiance.x,.045,uGlass));
  float key = max(dot(n, normalize(uKey)), 0.0);
  float roughness=mix(uRoughness,min(.85,uRoughness+.26),finish);
  float soft = pow(max(dot(r, normalize(uKey)), 0.0), mix(18.0,4.0,roughness));
  float strip = pow(max(dot(r, normalize(vec3(-uKey.x, 0.16, 0.72))), 0.0), mix(64.0,16.0,roughness));
  float grain=cos(grainPhase);
  float brushed=1.0+grain*.20*uSurface.z*grainAA;
  strip*=mix(1.0,brushed,max(uBrush,uGlass*.35));
  // 反射条带在真实局部加工方向上调制，避免直接全局叠色。
  vec3 tangent=vGrainAxis-n*dot(n,vGrainAxis);
  float directional=dot(r,tangent)/max(length(tangent),.0001);
  strip*=.80+.20*directional*directional;
  soft*=1.0-grain*.10*uSurface.z*grainAA;
  float rim = pow(max(dot(r, normalize(vec3(0.05, -0.9, -0.35))), 0.0), 12.0);
  float bounce=max(dot(n,normalize(vec3(-uKey.x,-.45,.7))),0.0);
  vec3 color = uTint * (0.075 + key * mix(0.22, 0.5, uGlass));
  color += mix(uTint,uAccent,.4)*bounce*uFill*.28;
  color += mix(uTint, vec3(0.97,0.99,1.0), 0.7) * (soft * 1.25 + strip * 1.8)*(.72+.45*reflectance);
  color += uAccent * rim * 0.78 + mix(uTint,uAccent,.38) * fresnel * 0.48;
  color += uGlass * vec3(0.12,0.19,0.27) * (0.2 + fresnel);
  // 薄膜虹彩近似随真实表面观察角变化，结晶时增强而非全局叠色。
  float optical = 0.5 + 0.5 * cos(mix(8.0,22.0,uFilm) * abs(dot(n, eye))+grain*uSurface.w*grainAA);
  vec3 film = 0.5 + 0.5 * cos(vec3(0.0,2.1,4.2) + optical * 4.0);
  vec3 spectrum=radianceSpectrum(facing,uGlass*.85+.15*uFilm);
  color += film*spectrum*fresnel*uGlass*uFilm*.38*uFormation;
  color += spectrum*reflectance*(.08+.14*strip)*(.35+.65*uGlass);
  // 低粗糙度高光与拉丝方向的反射层；晶体仍是实体光学近似，不模拟真实透射。
  float grazing=pow(1.0-max(0.0,dot(n,eye)),5.0);
  float edge=pow(max(0.0,dot(r,normalize(vec3(uKey.x*.4,.9,-.2)))),mix(80.0,12.0,uRoughness));
  float facet=pow(max(0.0,dot(n,normalize(uKey+eye))),mix(72.0,14.0,uRoughness));
  color+=mix(uTint,uAccent,.28)*edge*(.35+.55*uGlass);
  color+=vec3(.96,.98,1.0)*facet*(.10+.32*(1.0-uRoughness));
  color*=1.0-.34*finish;
  color+=mix(uTint,uAccent,.45)*finishEdge*(.04+.11*fresnel);
  color+=uAccent*grazing*uCinema.z*.24;
  color+=mix(uAccent,vec3(.9,.96,1.0),.42)*lifeWave*(.10+.28*finish+.18*fresnel);
  color+=mix(uTint,uAccent,.44)*max(0.0,grain)*grainAA*uSurface.z*(.035+.065*uSurface.w)*(.3+.7*fresnel);
  float depth=max(0.0,vEye.z-uFocus);
  float aerial=1.0-exp(-depth*uCinema.y*(.20+.30*uRadiance.z));
  // 焦外层只调整局部反射对比度，不模拟真实光学模糊，也不增加后处理。
  float focusFalloff=smoothstep(.025,.24,abs(vEye.z-uFocus)/max(1.0,uFocus))*uCinema.w*uAperture;
  color=mix(color,color*.72+uTint*.08,focusFalloff*.28);
  color=mix(color,mix(uAccent,vec3(.018,.026,.048),.82),aerial);
  // 新生成的表面先保留低反射色，再恢复既有材质；前沿不改变透明度或深度写入。
  color=mix(color,uTint*.42+uAccent*.18,anneal*.35);
  color+=uAccent*anneal*.24;
  color += mix(uAccent,vec3(.92,.97,1.0),.72)*birthEdge*1.15;
  color *= (0.62 + 0.38 * uFormation)*uCinema.x;
  color = radianceTone(color,.65);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

/** 柔边点光源直接由几何位置投影；不加载粒子纹理。 */
export const dustVertex = `
uniform float uRatio;
attribute float aLight;
varying float vLight;
void main(){
  vec4 view = modelViewMatrix * vec4(position,1.0);
  vLight = aLight;
  gl_Position = projectionMatrix * view;
  gl_PointSize = clamp((1.4 + aLight * 3.8) * uRatio * 5.8 / max(1.0,-view.z),1.0,8.0);
}
`;
export const dustFragment = `
uniform vec3 uTint;
uniform float uDust;
varying float vLight;
void main(){
  float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
  float halo = 1.0-smoothstep(0.05,1.0,radius);
  float core = 1.0-smoothstep(0.0,0.32,radius);
  vec3 color = mix(uTint,vec3(0.88,0.96,1.0),core * 0.85);
  gl_FragColor = vec4(color,(halo * halo * 0.65 + core * 0.35) * vLight * uDust);
  #include <colorspace_fragment>
}
`;

/** 三维运动光迹：沿真实解析粒子路径，以尾端权重混合章节色与白色头光。 */
export const trailVertex = `
attribute float aWeight;
varying float vWeight;
void main(){
  vWeight=aWeight;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}
`;
export const trailFragment = `
uniform vec3 uTint;
uniform vec3 uAccent;
uniform float uTrailOpacity;
varying float vWeight;
void main(){
  vec3 color=mix(uAccent,uTint,smoothstep(.15,.8,vWeight));
  color=mix(color,vec3(.94,.97,1.0),pow(vWeight,5.0)*.55);
  gl_FragColor=vec4(color,vWeight*uTrailOpacity*.48);
  #include <colorspace_fragment>
}
`;
