// Horizon scene art; no browser or renderer lifecycle dependencies.
export const horizonFragmentShader = `
precision highp float;
uniform vec2 uSize;
uniform float uTime;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(13.1,7.7);a*=.5;}return v;}
float stars(vec2 p,float scale){vec2 q=p*scale;vec2 cell=floor(q);vec2 pos=vec2(hash(cell+1.),hash(cell+17.));float d=length(fract(q)-pos);float h=hash(cell+31.);return (1.-smoothstep(.006,.045+.035*h,d))*step(.76,h)*(.5+.5*h);}
float segment(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.));}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize;float aspect=uSize.x/uSize.y;
  vec2 p=(uv-vec2(.5,.5))*vec2(aspect,1.);
  float horizon=.18-.085*pow(abs(uv.x-.5)*2.,1.8);
  float height=uv.y-horizon;
  vec3 night=vec3(.025,.04,.075);
  vec3 dusk=vec3(.20,.23,.33);
  vec3 color=mix(dusk,night,smoothstep(0.,.65,height));
  float horizontal=p.x*.9;
  float glow=exp(-horizontal*horizontal*6.-height*height*95.);
  color+=vec3(.28,.17,.11)*glow;
  float band=p.y+.32*p.x-.20;
  float cloud=fbm(p*5.+vec2(uTime*.006,0.))*fbm(p*18.+3.);
  color+=vec3(.17,.21,.31)*exp(-band*band*24.)*cloud*.65;
  float star=stars(p,78.)*.45+stars(p+vec2(3.,5.),154.)*.33+stars(p+vec2(7.,9.),39.)*.8;
  star*=smoothstep(.02,.27,height);
  color+=vec3(.72,.81,1.)*star*(.92+.08*sin(uTime*.8+hash(floor(p*80.))*6.28));
  float ground=smoothstep(-.003,.001,height);
  vec3 earth=mix(vec3(.009,.014,.026),vec3(.04,.055,.08),smoothstep(-.14,0.,height));
  color=mix(earth,color,ground);
  color+=vec3(.28,.22,.18)*exp(-abs(height)*600.)*.6;
  // A small human silhouette: a point of view, never a product UI.
  vec2 h=vec2(p.x,uv.y-horizon);
  float body=min(segment(h,vec2(0,.024),vec2(0,.011)),min(segment(h,vec2(0,.011),vec2(-.004,.001)),segment(h,vec2(0,.011),vec2(.004,.001))));
  body=min(body,min(segment(h,vec2(0,.021),vec2(-.005,.013)),segment(h,vec2(0,.021),vec2(.005,.013))));
  float person=max(1.-smoothstep(.0014,.0025,body),1.-smoothstep(.0028,.0036,length(h-vec2(0,.029))));
  color=mix(color,vec3(.008,.011,.018),person);
  color*=1.-.18*dot(p,p);
  gl_FragColor=vec4(max(color,0.),1.);
}
`;
