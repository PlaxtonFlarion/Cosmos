// Horizon 场景的视觉实现，不依赖浏览器或渲染器生命周期。
export const horizonFragmentShader = `
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform vec4 uTravel[3];
uniform vec2 uLook;
uniform float uReveal;
uniform float uFocus;
uniform float uDetail;
uniform vec3 uTrace;
uniform float uLens;
uniform float uSignature;
uniform float uAtmosphere;
uniform vec3 uEvent;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
// 像素足迹越过高频尺度时，将不可分辨的噪声连续收束到中性密度。
float fbm(vec2 p,float footprint){
  float v=0.,a=.5;
  for(int i=0;i<5;i++){
    float weight=1.-smoothstep(.35,.95,footprint);
    float n=.5;
    if(weight>0.)n=mix(.5,noise(p),weight);
    v+=a*n;
    p=p*2.03+vec2(13.1,7.7);a*=.5;footprint*=2.03;
  }
  return v;
}
// 空间化渐显以局部相位错开细节，不采用全屏硬遮罩或闪烁式循环。
float reveal(float start,float end,float delay){return smoothstep(start+delay,end+delay,uReveal);}
// 星核按实际像素足迹过滤，降低低分辨率下的闪烁与锯齿。
float stars(vec2 p,float scale,float twinkle,float speed,float slope,vec4 travel){
  // 各层连续前行，轻微错峰加减速；空间剪切有界，不随时间积累或形成旋转。
  float flowTime=uTime;
  p.x-=.012*speed/.0076*(sin(p.y*3.+flowTime*.035)-sin(p.y*3.));
  // CPU 双精度计算整格及小数位移；局部采样不再减去长时间累计的大坐标。
  vec2 q=p*scale-travel.zw,cell=mod(floor(q)-travel.xy,2048.);
  vec2 pos=.15+.7*vec2(hash(cell+1.),hash(cell+17.));
  vec2 offset=fract(q)-pos;
  float d=length(offset),h=hash(cell+31.),r=.035+.045*h;
  float aa=max(.004,length(fwidth(q))*.5);
  // 闪烁相位绑定星体所属单元，而不是屏幕像素；复用已有随机值。
  float shimmer=1.-twinkle*(1.-sin(uTime*.65+h*6.2831853));
  // 星体自身的低频明暗相位：大多数保持微弱起伏，少数经历较深的渐隐与回归。
  float amplitude=mix(.16,.62,smoothstep(.72,.86,pos.y));
  float life=1.-amplitude*(.5+.5*cos(uTime*(.055+.045*pos.x)+pos.y*6.2831853));
  // 随机星位距网格边缘至少 .15；限制光核支撑，防止跨格采样时突然跳变。
  float inner=max(0.,r-aa),outer=min(.15,r+aa);
  float core=1.-smoothstep(inner,outer,d);
  // 解析式短曝光：在迁移反方向延展微光，保留原星核，不缓存历史帧。
  float shutter=min(.045,scale*speed*.12)*smoothstep(0.,.8,flowTime)*(1.-smoothstep(.12,.32,aa));
  vec2 direction=normalize(vec2(1.,slope));
  float lag=clamp(-dot(offset,direction),0.,shutter);
  float trail=1.-smoothstep(inner,outer,length(offset+direction*lag));
  float exposure=core+.24*max(0.,trail-core)*(1.-smoothstep(.105,.15,d));
  // 按平滑圆盘的径向积分校准星核光量，避免降低分辨率时无故变暗。
  float span=outer-inner;
  float flux=min(1.,r*r/(inner*outer+.3*span*span));
  float star=exposure*flux*step(.76,h)*(.5+.5*h)*shimmer*life;
  // 亚像素星野逐渐转为低亮度积分近似，不新增采样或不连续的随机细节。
  return mix(star,.0039,smoothstep(.18,.5,aa));
}
// 星域信标是艺术坐标，并非真实天文位置或技术依赖关系。
// 光路与星核共用同一位置函数，观察视差不会造成端点脱离。
// 观察方向以屏幕高度为物理单位；信标与天球弧使用相同的屏幕坐标位移。
vec2 beaconLook(){return uLook*vec2(uSize.y/uSize.x,1.)*.006;}
// 窄屏将天球构图围绕天顶中心收束；所有星核、光路和折射锚点共享此变换。
vec2 atlasScale(){return 1.-vec2(.12,.09)*(1.-smoothstep(.55,1.2,uSize.x/uSize.y));}
float beaconScale(float aspect){return min(1.,aspect/.78);}
vec2 beaconPosition(vec2 at,float phase){
  at=vec2(.5,.9)+(at-vec2(.5,.9))*atlasScale();
  return at+vec2(.006*sin(uTime*.06+phase),.004*cos(uTime*.08+phase))+beaconLook();
}
// 六个星域共享星核坐标与曝光，仅在局部叠加不同的艺术光学印记。
float signatureLine(float distance,float aa){
  return 1.-smoothstep(aa*.35,aa*1.5,abs(distance));
}
vec3 stellarSignature(vec2 q,vec3 tint,int identity,float aa,float phase){
  // 星核、衍射与印记共用物理尺寸，避免窄屏光晕独立膨胀。
  float r=length(q);
  float envelope=1.-smoothstep(.027,.046,r);
  float detail=smoothstep(.45,.95,uDetail);
  if(envelope<=0.||uSignature<=0.)return vec3(0.);
  float pixel=max(aa,.00055);
  float t=uTime;
  vec3 light=vec3(0.);
  if(identity==0){
    // Framix：错位时间切片，三道短光迹在同一时间基准上交换亮度。
    vec2 v=vec2(q.x+.36*q.y,q.y);
    float extent=1.-smoothstep(.014,.028,abs(v.x));
    float lanes=signatureLine(v.y+.009,pixel)*(.55+.15*sin(t*.31))
      +signatureLine(v.y-.009,pixel)*(.55-.15*sin(t*.31));
    light=tint*extent*lanes*.085;
  }else if(identity==1){
    // Memrix：定向晶体折射，暖冷分离仅出现于细窄的光谱边缘。
    float axis=q.y-.46*q.x;
    float extent=1.-smoothstep(.012,.035,abs(q.x));
    light=extent*(vec3(.46,.73,1.)*signatureLine(axis+.0025,pixel)
      +vec3(1.,.68,.46)*signatureLine(axis-.0025,pixel))*.10;
  }else if(identity==2){
    // AppServer：倾斜的双层吸积光弧，近侧比远侧更明亮。
    vec2 v=vec2(.94*q.x+.34*q.y,-.34*q.x+.94*q.y);
    float radius=length(v*vec2(1.,2.3));
    float disk=signatureLine(radius-.023,pixel*1.5)+.42*signatureLine(radius-.032,pixel);
    light=tint*disk*(.55+.45*smoothstep(-.008,.008,v.y))*.15;
  }else if(identity==3){
    // Fabric：弯曲空间织纹，局部交叉处以遮挡差形成前后关系。
    float warp=q.y+.004*sin(q.x*170.+t*.15);
    float weft=q.x+.004*cos(q.y*150.-t*.12);
    float a=signatureLine(abs(warp)-.010,pixel);
    float b=signatureLine(abs(weft)-.012,pixel);
    light=tint*(a+.6*b*(1.-.65*a))*.072;
  }else if(identity==4){
    // Mind：稀疏概率晶面，角向聚束而非随机逐帧闪烁。
    float facet=abs(q.x)+.85*abs(q.y);
    float pulse=.78+.22*cos(t*.26+phase);
    light=tint*(signatureLine(facet-.022,pixel)+.35*signatureLine(facet-.032,pixel))*pulse*.095;
  }else{
    // Aether：双星伴核绕同一中心，细光桥始终与两端同轴。
    vec2 axis=vec2(cos(t*.19+.6),sin(t*.19+.6));
    vec2 offset=axis*.012;
    float pair=exp(-dot(q-offset,q-offset)*52000.)+exp(-dot(q+offset,q+offset)*52000.);
    float along=dot(q,axis),across=dot(q,vec2(-axis.y,axis.x));
    float bridge=signatureLine(across,pixel)*(1.-smoothstep(.009,.014,abs(along)));
    light=tint*(pair*.17+bridge*.065);
  }
  return light*envelope*(.55+.45*detail)*uSignature*reveal(2.2,4.5,phase*.08);
}
vec3 beacon(vec2 uv,vec2 at,vec3 tint,float phase,float aspect,int identity){
  at=beaconPosition(at,phase);
  float scale=beaconScale(aspect);
  vec2 p=(uv-at)*vec2(aspect,1.)/scale;
  float d=length(p),aa=1./(uSize.y*scale);
  float nucleus=1.-smoothstep(.0015,.0035+aa,d);
  float halo=exp(-d*d*6500.);
  float breath=.86+.14*sin(uTime*.36+phase);
  float arrival=reveal(1.05,2.85,phase*.23);
  // 柔光先到达，星核随后凝聚；稳定后仅保留克制的光学呼吸。
  float corona=exp(-d*d*1550.);
  float coreArrival=reveal(1.5,3.25,phase*.23);
  vec3 light=tint*(corona*.045*reveal(.65,2.4,phase*.23)+halo*.14*arrival+nucleus*.62*coreArrival)*breath;
  // 仅两颗主星出现光学衍射；细长星芒沿观察角轻微偏转，避免满天十字。
  if(identity==0||identity==2){
    float detail=smoothstep(.45,.95,uDetail);
    // 观察角只微调衍射方向，星核和光路位置保持不变。
    float tilt=.18+.045*uLook.x;
    vec2 ray=abs(vec2(p.x+tilt*p.y,p.y-tilt*p.x));
    float width=max(aa*.65,.00045);
    float spike=exp(-ray.y/width-ray.x*105.)+exp(-ray.x/width-ray.y*155.);
    light+=detail*coreArrival*breath*spike*mix(tint,vec3(.83,.91,1.),.4)*.085;
  }
  return light+stellarSignature(p,tint,identity,aa,phase);
}
// 在物理比例坐标中绘制纤细光路，生长前缘柔化，端点不会延伸至星核之外。
float traceSegment(vec2 uv,vec2 a,vec2 b,float progress,float aspect){
  if(progress<=0.)return 0.;
  vec2 scale=vec2(aspect,1.),p=(uv-a)*scale,v=(b-a)*scale;
  float t=clamp(dot(p,v)/max(dot(v,v),.000001),0.,1.);
  float d=length(p-v*t);
  float aa=1./uSize.y;
  // 柔化前缘延伸至目标点，满相位时端点完整连接，不在星核前留下暗缝。
  float growth=min(1.,progress);
  float head=(1.-smoothstep(growth,growth+.08,t))*smoothstep(0.,.08,growth);
  float line=1.-smoothstep(.2*aa,1.15*aa,d);
  // 共鸣波沿既有光路传播，驻留及消隐阶段不再激发。
  float offset=(t-progress)*7.;
  float resonance=exp(-offset*offset)*sin(3.14159265*clamp(uTrace.y,0.,1.));
  float halo=exp(-d*d*36000.);
  return head*(line*(1.+.16*resonance)+halo*(.15+.12*resonance));
}
float constellation(vec2 uv,float aspect){
  // 隐藏期跳过全部光路求值；始终只有一个星座组活跃。
  if(uTrace.z<=0.)return 0.;
  vec2 a,b,c;
  if(uTrace.x<.5){
    a=beaconPosition(vec2(.10,.66),.2);
    b=beaconPosition(vec2(.22,.80),1.1);
    c=beaconPosition(vec2(.39,.89),2.2);
  }else{
    a=beaconPosition(vec2(.63,.86),3.4);
    b=beaconPosition(vec2(.79,.76),4.6);
    c=beaconPosition(vec2(.91,.63),5.5);
  }
  float first=traceSegment(uv,a,b,2.*uTrace.y,aspect);
  float second=traceSegment(uv,b,c,max(0.,2.*uTrace.y-1.),aspect);
  return uTrace.z*max(first,second);
}
// 局部解析折射：采用紧支撑的径向采样偏移，不求解真实广义相对论透镜。
// 核心无奇点，外边界位移及一阶变化归零；星域信标和地平线不参与折射。
vec2 gravityBend(vec2 delta,float strength){
  float r=length(delta);
  float envelope=1.-smoothstep(.035,.18,r);
  return delta*(.022*strength*envelope/(r+.035));
}
// 地平线光境是解析式艺术散射；距离使用参考画布尺度，不随绘制缓冲区缩放。
vec3 horizonRadiance(float altitude,float horizontal,float detail){
  float h=max(0.,altitude);
  float skyOnly=smoothstep(0.,.005,h)*(1.-smoothstep(.12,.24,h));
  float center=exp(-horizontal*horizontal*5.);
  float arrival=.38+.62*reveal(.1,2.8,0.);
  // 广域冷色散射、低空暖色气溶胶和贴近地平线的微细光层。
  float blue=exp(-h*16.)*(.35+.65*center);
  float amber=exp(-h*42.)*center;
  float layer=exp(-h*120.)*(.55+.45*center);
  float breath=.97+.03*cos(uTime*.09+horizontal*1.8);
  vec3 scatter=vec3(.035,.075,.14)*blue
    +vec3(.15,.073,.029)*amber
    +vec3(.10,.09,.075)*layer*(.65+.35*detail);
  return scatter*skyOnly*arrival*breath*uAtmosphere;
}
// 高亮压缩保持 RGB 比例，避免星芒叠加时逐通道截断造成色偏。
vec3 opticalShoulder(vec3 color){
  color=max(color,0.);
  float peak=max(color.r,max(color.g,color.b));
  float excess=max(0.,peak-.82);
  float mapped=.82+excess/(1.+excess/.18);
  return color*(peak>.82?mapped/peak:1.);
}
// 正文保护只作用于变化的星云和星尘光量，不压暗基础天幕或地平线散射。
// 以亮度肩部保持 RGB 比例，低亮度细节仍然保留，向外围连续恢复原始光量。
vec3 quietRadiance(vec3 light,float protection){
  float peak=max(light.r,max(light.g,light.b));
  float excess=max(0.,peak-.045);
  return light/(1.+protection*excess*5.);
}
// 低频流光只在天顶出现，紧支撑尾迹与双重曝光包络避免闪烁和全屏扰动。
vec3 celestialEvent(vec2 uv,float aspect){
  if(uEvent.y<=0.||uv.y<=.78)return vec3(0.);
  float side=1.-2.*uEvent.z;
  vec2 center=vec2(.5+side*mix(-.32,-.14,uEvent.x),mix(.96,.87,uEvent.x));
  vec2 q=(uv-center)*vec2(aspect,1.);
  vec2 axis=normalize(vec2(side*.18*aspect,-.09));
  float along=dot(q,axis),across=dot(q,vec2(-axis.y,axis.x));
  float width=max(1./uSize.y,.001);
  float tail=smoothstep(-.075,-.009,along)*(1.-smoothstep(0.,.006,along));
  float line=exp(-abs(across)/width)*tail;
  float core=exp(-dot(q,q)*46000.);
  vec3 tint=mix(vec3(.66,.79,1.),vec3(1.,.78,.56),uEvent.z);
  return tint*(line*.14+core*.19)*uEvent.y*smoothstep(.78,.84,uv.y);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize;float aspect=uSize.x/uSize.y;
  vec2 p=(uv-vec2(.5,.5))*vec2(aspect,1.);
  // 对齐 horizon.svg 的 1440×900 画布及 center bottom / cover 裁切规则。
  // SVG 曲线 M0 815 Q720 670 1440 815 在底部原点的高度为 85+290x(1-x)。
  float cover=max(uSize.x/1440.,uSize.y/900.);
  float x=.5+(uv.x-.5)*uSize.x/(1440.*cover);
  float horizon=(85.+290.*x*(1.-x))*cover/uSize.y;
  float height=uv.y-horizon;
  vec2 shield=(uv-vec2(.5,.52))/vec2(.34,.31);
  float safe=1.-.88*exp(-dot(shield,shield));
  float detail=smoothstep(.45,.95,uDetail);
  // 与金色主星共享观察坐标；使用等比例物理坐标避免宽屏与窄屏扭曲。
  float opticalScale=beaconScale(aspect);
  vec2 lensDelta=(uv-beaconPosition(vec2(.91,.63),5.5))*vec2(aspect,1.)/opticalScale;
  float lensStrength=uLens*reveal(1.2,4.8,0.)*(.65+.35*detail)*safe;
  vec2 bend=gravityBend(lensDelta,lensStrength)*opticalScale*uSize.y/(900.*cover);
  vec3 night=vec3(.025,.04,.075);
  vec3 dusk=vec3(.20,.23,.33);
  vec3 color=mix(dusk,night,smoothstep(0.,.65,height));
  float horizontal=p.x*.9;
  float glow=exp(-horizontal*horizontal*6.-height*height*95.);
  color+=vec3(.28,.17,.11)*glow;
  // 原地平线轮廓和暖色基底不变，新增光层仅在天幕侧显现。
  color+=horizonRadiance(height*uSize.y/(900.*cover),horizontal,detail);
  // 星云沿静态素材的斜向光带展开，保持参考画布裁切一致。
  vec2 ref=vec2((x-.5)*1.6,uv.y*uSize.y/(900.*cover)-.5);
  // 逆向采样实现与信标同向的视觉位移；参考画布缩放不改变物理视差。
  vec2 viewShift=uLook*uSize.y/(900.*cover);
  // 星云保持斜向构图，缓慢舒展而非随星野无限移出画面。
  vec2 cloudDrift=vec2(.055*sin(uTime*.012),.035*sin(uTime*.017));
  vec2 q=ref-vec2(.28,.233)-viewShift*.014-cloudDrift+bend*.32;
  vec2 lane=vec2(.92*q.x+.39*q.y,-.39*q.x+.92*q.y);
  // 保留两次 FBM 采样，以宽光晕、细尘带和暗隙塑造层次。
  // 低频密度改变高频采样坐标，形成内部剪切、褶皱与层间呼吸，而非整片平移。
  // 在变形前统一估计足迹，避免对已经过滤的密度再次求高阶导数。
  vec2 laneFoot=fwidth(lane);
  float haze=fbm(lane*vec2(4.,10.)+vec2(.16*sin(uTime*.034),.04*cos(uTime*.027)),length(laneFoot*vec2(4.,10.)));
  // 细尘相对广域云层缓慢剪切，幅度有界且相位随空间变化，不造成整体往返拖动。
  vec2 fold=lane+vec2((haze-.5)*.07+.035*sin(uTime*.024+lane.y*3.),.018*sin(lane.x*9.+uTime*.042));
  float dust=fbm(fold*vec2(15.,28.)+3.,1.25*length(laneFoot*vec2(15.,28.)));
  float band=lane.y+(haze-.5)*.12+.012*sin(lane.x*12.+dust*3.);
  float envelope=exp(-lane.x*lane.x*1.5)*smoothstep(.04,.22,height);
  float broad=exp(-band*band*27.)*haze;
  float core=exp(-band*band*125.)*haze*(.3+.7*dust);
  float gapOffset=(band-.025-.025*(haze-.5))*24.;
  float gap=exp(-gapOffset*gapOffset)*smoothstep(.30,.65,dust);
  // 同一密度场雕刻细丝、半透明背光层及尘埃遮挡，不新增 FBM 或光线步进。
  float ridge=1.-abs(2.*dust-1.);
  float strand=(band+.028)*14.;
  float filament=pow(max(0.,ridge),5.)*exp(-strand*strand);
  float cavity=smoothstep(.24,.60,haze)*(1.-.78*gap);
  float cloudArrival=reveal(.2,3.1,.4*clamp(lane.x+.5,0.,1.));
  float filamentArrival=reveal(.8,3.8,.35*dust);
  // 以现有密度采样细分暖冷光带，无额外 FBM 或纹理请求。
  vec3 cloudTint=mix(vec3(.075,.115,.22),vec3(.14,.19,.28),dust);
  vec3 filamentTint=mix(vec3(.14,.15,.24),vec3(.24,.19,.17),haze);
  vec2 focusDelta=(uv-(.5+.5*uLook))*vec2(aspect,1.);
  // 观察仅增强已有密度和光学细节，不绘制跟随指针的实体光圈。
  float observation=uFocus*exp(-dot(focusDelta,focusDelta)*13.);
  float response=observation*safe;
  float breath=.96+.04*sin(uTime*.13+lane.x*2.5+haze*4.);
  vec3 cloudLight=envelope*(cloudTint*broad*mix(.22,1.,cloudArrival)+filamentTint*core*cavity*filamentArrival*breath);
  cloudLight+=safe*envelope*filamentArrival*vec3(.18,.16,.19)*filament*(.12+.24*detail)*(1.+.45*response);
  // 三层星野始终同向流逝，速度按深度递增；观察视差与时间迁移独立叠加。
  float farStars=stars(ref+vec2(3.,5.)-viewShift*.006+bend,154.,0.,.0032,.22,uTravel[0]);
  float midStars=stars(ref-viewShift*.018+bend*.48,78.,0.,.005,.28,uTravel[1]);
  float nearStars=stars(ref+vec2(7.,9.)-viewShift*.036+bend*.12,39.,.06,.0076,.34,uTravel[2]);
  float extinction=smoothstep(.035,.29,height);
  float delay=.38*clamp(uv.x+.3*(1.-uv.y),0.,1.);
  float farArrival=mix(.35,1.,reveal(0.,1.5,delay));
  float midArrival=reveal(.25,2.5,delay);
  float nearArrival=reveal(.75,3.4,delay);
  // 同一星云密度场遮蔽后方星辰，中景保留部分透光，近景不受遮蔽。
  float veil=1.-.42*envelope*cloudArrival*clamp(broad+core+.3*gap,0.,1.);
  vec3 starLight=extinction*(vec3(.45,.60,.86)*farStars*.35*farArrival*veil+vec3(.66,.79,1.)*midStars*.48*midArrival*mix(1.,veil,.45)+vec3(1.,.88,.72)*nearStars*.68*nearArrival);
  color+=quietRadiance(cloudLight+starLight,1.-safe);
  // 居中正文保持低对比背景；星域集中在天穹外围，不新增 DOM 标记。
  // 从左至右按学习难度：Memrix、Framix、Mind、Aether、Fabric、AppServer。
  // 最后一个参数为稳定光学身份，并不是阅读序号；颜色与材质随产品迁移。
  vec3 atlas=beacon(uv,vec2(.10,.66),vec3(.88,.96,1.),.2,aspect,1)
    +beacon(uv,vec2(.22,.80),vec3(.72,.84,1.),1.1,aspect,0)
    +beacon(uv,vec2(.39,.89),vec3(.78,.65,.98),2.2,aspect,4)
    +beacon(uv,vec2(.63,.86),vec3(.76,.87,1.),3.4,aspect,5)
    +beacon(uv,vec2(.79,.76),vec3(.48,.85,.84),4.6,aspect,3)
    +beacon(uv,vec2(.91,.63),vec3(.96,.82,.64),5.5,aspect,2);
  // 两条稀薄的天球弧线仅在上方天幕可见，避免穿越文字主体。
  float ax=uv.x-.5;
  vec2 arcLook=beaconLook(),frameScale=atlasScale();
  float arcX=(ax-arcLook.x)/frameScale.x;
  float arcY=.9-.95*arcX*arcX*frameScale.y+arcLook.y;
  float lineAA=1.25/uSize.y;
  float arc=1.-smoothstep(0.,lineAA,abs(uv.y-arcY));
  float echo=1.-smoothstep(0.,lineAA,abs(uv.y-arcY-.037*frameScale.y));
  // 主弧从天顶向两翼展开，回声弧稍后显影；完成后仅有低幅亮度变化。
  float arcDelay=abs(arcX)*1.2;
  float arcArrival=reveal(1.5,3.65,arcDelay);
  float echoArrival=reveal(2.,4.35,arcDelay);
  float pulse=.94+.06*cos(uTime*.24-arcX*5.);
  color+=extinction*safe*(atlas*(1.+.16*response)+vec3(.16,.23,.34)*(arc*.20*arcArrival+echo*.09*echoArrival)*pulse);
  // 中央正文保持安静，瞬息光路只在天顶及左右外围显现。
  float perimeter=max(smoothstep(.72,.83,uv.y),smoothstep(.24,.38,abs(ax)));
  color+=extinction*safe*perimeter*constellation(uv,aspect)*vec3(.26,.37,.52)*(.12+.08*detail+.04*response);
  // 不闭合的淡金折射弧只在主星外围若隐若现；不覆盖正文或地平线。
  float lensR=length(lensDelta);
  float rim=(lensR-.052)*95.;
  float angleWeight=smoothstep(.15,.85,abs(dot(lensDelta,vec2(.89,.45)))/max(lensR,.001));
  float arcLight=exp(-rim*rim)*angleWeight*(1.-smoothstep(.08,.18,lensR));
  color+=extinction*lensStrength*detail*vec3(.22,.18,.14)*arcLight*.10;
  color+=extinction*safe*celestialEvent(uv,aspect)*(.55+.45*detail);
  float ground=smoothstep(-.003,.001,height);
  vec3 earth=mix(vec3(.009,.014,.026),vec3(.04,.055,.08),smoothstep(-.14,0.,height));
  color=mix(earth,color,ground);
  color+=vec3(.28,.22,.18)*exp(-abs(height)*600.)*.6;
  // 宽屏边缘仍保留暗部层次，避免二次渐晕变成负数。
  color*=1.-.18*min(dot(p,p),2.);
  gl_FragColor=vec4(opticalShoulder(color),1.);
}
`;
