// Horizon 场景的视觉实现，不依赖浏览器或渲染器生命周期。
export const horizonFragmentShader = `
precision highp float;
uniform vec2 uSize;
uniform float uTime;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(13.1,7.7);a*=.5;}return v;}
float stars(vec2 p,float scale){vec2 q=p*scale;vec2 cell=floor(q);vec2 pos=vec2(hash(cell+1.),hash(cell+17.));float d=length(fract(q)-pos);float h=hash(cell+31.);return (1.-smoothstep(.006,.045+.035*h,d))*step(.76,h)*(.5+.5*h);}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize;float aspect=uSize.x/uSize.y;
  vec2 p=(uv-vec2(.5,.5))*vec2(aspect,1.);
  // 对齐 horizon.svg 的 1440×900 画布及 center bottom / cover 裁切规则。
  // SVG 曲线 M0 815 Q720 670 1440 815 在底部原点的高度为 85+290x(1-x)。
  float cover=max(uSize.x/1440.,uSize.y/900.);
  float x=.5+(uv.x-.5)*uSize.x/(1440.*cover);
  float horizon=(85.+290.*x*(1.-x))*cover/uSize.y;
  float height=uv.y-horizon;
  vec3 night=vec3(.025,.04,.075);
  vec3 dusk=vec3(.20,.23,.33);
  vec3 color=mix(dusk,night,smoothstep(0.,.65,height));
  float horizontal=p.x*.9;
  float glow=exp(-horizontal*horizontal*6.-height*height*95.);
  color+=vec3(.28,.17,.11)*glow;
  // 星云沿静态素材的斜向光带展开，保持参考画布裁切一致。
  vec2 ref=vec2((x-.5)*1.6,uv.y*uSize.y/(900.*cover)-.5);
  vec2 q=ref-vec2(.28,.233);
  vec2 lane=vec2(.92*q.x+.39*q.y,-.39*q.x+.92*q.y);
  // 保留两次 FBM 采样，以宽光晕、细尘带和暗隙塑造层次。
  float haze=fbm(lane*vec2(4.,10.)+vec2(uTime*.006,0.));
  float dust=fbm(lane*vec2(15.,28.)+3.);
  float band=lane.y+(haze-.5)*.075;
  float envelope=exp(-lane.x*lane.x*1.5)*smoothstep(.04,.22,height);
  float broad=exp(-band*band*27.)*haze;
  float core=exp(-band*band*125.)*haze*(.3+.7*dust);
  float gapOffset=(band-.025)*21.;
  float gap=exp(-gapOffset*gapOffset)*smoothstep(.36,.66,dust);
  color+=envelope*(vec3(.09,.13,.24)*broad+vec3(.18,.16,.23)*core*(1.-.65*gap));
  // 三层星野保持固定位置，仅较亮的近层星光缓慢变化。
  float farStars=stars(ref+vec2(3.,5.),154.);
  float midStars=stars(ref,78.);
  float nearStars=stars(ref+vec2(7.,9.),39.);
  float extinction=smoothstep(.035,.29,height);
  float shimmer=.94+.06*sin(uTime*.65+hash(floor(ref*39.))*6.28);
  color+=extinction*(vec3(.45,.60,.86)*farStars*.35+vec3(.66,.79,1.)*midStars*.48+vec3(1.,.88,.72)*nearStars*.68*shimmer);
  float ground=smoothstep(-.003,.001,height);
  vec3 earth=mix(vec3(.009,.014,.026),vec3(.04,.055,.08),smoothstep(-.14,0.,height));
  color=mix(earth,color,ground);
  color+=vec3(.28,.22,.18)*exp(-abs(height)*600.)*.6;
  // 宽屏边缘仍保留暗部层次，避免二次渐晕变成负数。
  color*=1.-.18*min(dot(p,p),2.);
  gl_FragColor=vec4(max(color,0.),1.);
}
`;
