/** 六枚标识的实体轮廓：正交扫掠截面、收尖端部与多层切割晶体。 */
type Vec = readonly [number,number,number];
type MeshData = {positions:number[];indices:number[];pathPhase?:number[];finish?:number[]};
type Section = readonly [width:number,depth:number,exponent:number];
type Ribbon = {center:(t:number)=>Vec;closed:boolean;segments:number;width:number;depth:number;twist?:number;taper?:number;profile?:(t:number)=>Section; machining?:(t:number)=>readonly [number,number]};
const tau=2*Math.PI;
const unit=(v:Vec):Vec=>{const l=Math.hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l];};
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rounded=(v:number,power:number)=>Math.sign(v)*Math.abs(v)**power;

/** 沿真实中心线的切向构造正交截面，避免非圆轨道的径向截面挤压。 */
export function sweepRibbon({center,closed,segments,width,depth,twist=0,taper=0,profile,machining}:Ribbon):MeshData {
  const sides=12,rings=closed?segments:segments+1;
  const positions:number[]=[],indices:number[]=[],pathPhase:number[]=[],finish:number[]=[];
  for(let i=0;i<rings;i++){
    const t=i/segments,p=center(t),a=center(t-.0001),b=center(t+.0001);
    const tangent=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
    const radial=unit(cross(tangent,Math.abs(tangent[2])>.99?[0,1,0]:[0,0,1]));
    const vertical=cross(radial,tangent);
    const roll=twist*t*tau,c=Math.cos(roll),s=Math.sin(roll);
    const taperScale=closed?1:1-taper*Math.abs(2*t-1)**5;
    const [w,d,exponent]=profile?.(t)??[1,1,.58];
    const [recess,collar]=machining?.(t)??[0,0];
    for(let j=0;j<sides;j++){
      const angle=tau*j/sides,channel=Math.abs(Math.sin(angle))**16;
      const u=rounded(Math.cos(angle),exponent)*width*w*.5*taperScale*(1+.055*collar);
      const v=rounded(Math.sin(angle),exponent)*depth*d*.5*taperScale*(1+.12*collar-recess*channel);
      const x=u*c-v*s,y=u*s+v*c;
      positions.push(p[0]+radial[0]*x+vertical[0]*y,p[1]+radial[1]*x+vertical[1]*y,p[2]+radial[2]*x+vertical[2]*y);
      pathPhase.push(t);finish.push(Math.min(1,recess*channel*2+collar*.45));
    }
  }
  for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides,c=((i+1)%rings)*sides+j,d=((i+1)%rings)*sides+(j+1)%sides;
    indices.push(a,c,b,b,c,d);
  }
  if(!closed){
    const first=positions.length/3;positions.push(...positions.slice(0,sides*3));
    const last=positions.length/3;positions.push(...positions.slice(segments*sides*3,(segments+1)*sides*3));
    for(let j=0;j<sides;j++){pathPhase.push(0);finish.push(finish[j]);}
    for(let j=0;j<sides;j++){pathPhase.push(1);finish.push(finish[segments*sides+j]);}
    // 凹槽截面不再假定凸多边形：从真实中心封盖，避免边缘扇形跨越凹口。
    const centerFirst=positions.length/3;
    positions.push(...center(0),...center(1));pathPhase.push(0,1);finish.push(.2,.2);
    for(let j=0;j<sides;j++)indices.push(centerFirst,first+j,first+(j+1)%sides,centerFirst+1,last+(j+1)%sides,last+j);
  }
  return {positions,indices,pathPhase,finish};
}
export type ArtRibbon='orbit'|'light'|'time'|'space'|'mind'|'connection'|'bridge';
/** 七种独立截面语言；闭环使用周期函数，确保接缝无截面跳变。 */
export function ribbonSection(kind:ArtRibbon,variant:number,raw:number):Section {
  const t=Math.max(0,Math.min(1,Number.isFinite(raw)?raw:0));
  const a=t*tau,crest=.5-.5*Math.cos(a);
  switch(kind){
    case 'orbit':return [.88+.25*crest, .76+.30*(.5+.5*Math.cos(a*2+variant*Math.PI)), .42+.18*crest];
    case 'light':return [.68+.54*crest, .72+.25*crest, .92-.24*crest];
    case 'time':return [.84+.23*(.5+.5*Math.cos(a*4)), .92+.15*Math.sin(a)**2, .34+.10*crest];
    case 'space':return [1+.14*Math.cos(a*3), .91+.17*Math.sin(a*3), .61+.17*Math.cos(a*2)];
    case 'mind':return [.89+.20*Math.cos(a*3), .96+.15*Math.cos(a*3), .45+.20*(.5-.5*Math.cos(a*3))];
    case 'connection':return [.85+.28*crest, .88+.20*(.5+.5*Math.cos(a+variant*Math.PI)), .72-.18*crest];
    case 'bridge':return [.72+.40*crest, .74+.36*crest, .90-.24*crest];
  }
}
/** 真实凹槽深度与加工肩线；整数周期闭环连续，频率受现有轴向细分约束。 */
const machiningProfiles={
  orbit:[6,.28,.65],light:[4,.14,.30],time:[8,.23,.85],space:[9,.33,.55],
  mind:[6,.30,.65],connection:[6,.32,.75],bridge:[4,.23,.90],
} as const;
export function machiningSection(kind:ArtRibbon,variant:number,raw:number):readonly [number,number]{
  const t=Math.max(0,Math.min(1,Number.isFinite(raw)?raw:0));
  const [cycles,depth,strength]=machiningProfiles[kind];
  const phase=t*tau*cycles+(variant%2)*Math.PI;
  const ridge=(.5+.5*Math.cos(phase))**4*strength;
  return [depth*(.82+.18*Math.cos(phase)),ridge];
}
/** 七类曲线（其中连接桥为 Aether 的独立部件），每类保留不同的轮廓语言。 */
export function artRibbon(kind:ArtRibbon,variant=0):MeshData {
  const sculpt=(ribbon:Ribbon)=>sweepRibbon({...ribbon,profile:t=>ribbonSection(kind,variant,t),machining:t=>machiningSection(kind,variant,t)});
  switch(kind){
    case 'orbit':return sculpt({center:t=>{const a=t*Math.PI*1.72+variant*Math.PI,r=.93+.17*Math.cos(a-variant*.6);return [r*Math.cos(a),r*.86*Math.sin(a),.19*Math.sin(2*a)+.10*Math.cos(a)];},closed:false,segments:88,width:variant?.16:.31,depth:.13,twist:variant?-.43:.43,taper:.74});
    case 'light':return sculpt({center:t=>{const a=-1.18+t*Math.PI*1.13,r=.78+.24*Math.sin(Math.PI*t);return [r*Math.cos(a),r*.92*Math.sin(a),.18*Math.sin(a*2)+.12*t];},closed:false,segments:56,width:.12,depth:.055,twist:.18,taper:.78});
    case 'time':return sculpt({center:t=>{const a=.25+t*Math.PI*1.69,skew=.10*Math.sin(a);return [.70*rounded(Math.cos(a),.48)+skew,.62*rounded(Math.sin(a),.48),.105*Math.sin(a*2)+.06*Math.cos(a)];},closed:false,segments:96,width:.235,depth:.115,taper:.44});
    case 'space':return variant===0?sculpt({center:t=>{const a=t*tau,r=.72+.26*Math.cos(3*a);return [r*Math.cos(2*a),r*Math.sin(2*a),.39*Math.sin(3*a)];},closed:true,segments:144,width:.24,depth:.09,twist:1}):sculpt({center:t=>{const a=t*tau,r=.42+.08*Math.cos(3*a+Math.PI/3);return [r*Math.cos(a),r*Math.sin(a),.10*Math.sin(3*a)];},closed:true,segments:72,width:.095,depth:.065});
    case 'mind':return sculpt({center:t=>{const a=t*tau,r=.44+.085*Math.cos(3*a-Math.PI/2);return [r*Math.cos(a),r*Math.sin(a),.08*Math.sin(3*a)];},closed:true,segments:72,width:.17,depth:.14,twist:0});
    case 'connection':return sculpt({center:t=>{const a=.56+t*Math.PI*1.48+variant*Math.PI;return [.57*rounded(Math.cos(a),.72),.61*rounded(Math.sin(a),.72),.12*Math.sin(a*2)];},closed:false,segments:80,width:.27,depth:.145,twist:variant?-.32:.32,taper:.72});
    case 'bridge':return sculpt({center:t=>[1.5*(t-.5),.24*Math.sin(t*tau),.16*Math.sin(t*Math.PI)],closed:false,segments:48,width:.15,depth:.085,twist:.5,taper:.58});
  }
}
/** 多层切割晶体：宽肩、斜切腰部与两个截断端面，独立面法线保留棱线。 */
/** 独立晶体切工：腰线、冠部、亭部均可改变，保持封闭表面与部件身份。 */
export type CrystalCut='classic'|'orbit'|'light'|'time'|'mind'|'connection';
const cuts={
  classic:[.28,.78,.83,.34,0,1],orbit:[.38,.87,.87,.38,.12,1],
  light:[.12,.71,.68,.18,-.17,.76],time:[.58,.94,.94,.58,.06,.64],
  mind:[.20,.64,.90,.25,.19,.86],connection:[.40,.82,.76,.40,-.12,.82],
} as const satisfies Record<CrystalCut,readonly [number,number,number,number,number,number]>;
export function cutCrystal(radius:number,top:number,bottom:number,sides:number,cut:CrystalCut='classic'):MeshData {
  const [foot,pavilion,crown,table,twist,depth]=cuts[cut];
  const groove=cut==='classic'?0:cut==='light'?.065:cut==='time'?.15:.11;
  // 在腰线两侧切出独立的凹陷层，保留真实棱面与硬法线；经典切工兼容原形。
  const rings=groove===0?
    [[-bottom,foot,-2],[-bottom*.53,pavilion,-1],[0,1,0],[top*.56,crown,1],[top,table,2]]:
    [[-bottom,foot,-2],[-bottom*.53,pavilion,-1],[-bottom*.11,.96,-.2],[-bottom*.045,1-groove,-.08],[top*.045,1-groove,.08],[top*.11,.97,.2],[top*.56,crown,1],[top,table,2]];
  const vertex=(ring:number,i:number):Vec=>{const [y,r,turn]=rings[ring],a=tau*i/sides+Math.PI/2+turn*twist;return [Math.cos(a)*radius*r,y,Math.sin(a)*radius*r*depth];};
  const positions:number[]=[],indices:number[]=[],finish:number[]=[];
  const face=(vertices:Vec[],layer=0)=>{const start=positions.length/3;for(const p of vertices){positions.push(...p);finish.push(layer);}for(let i=1;i<vertices.length-1;i++)indices.push(start,start+i,start+i+1);};
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<sides;i++)face([vertex(k,i),vertex(k+1,i),vertex(k+1,i+1),vertex(k,i+1)],groove&&k>=2&&k<=4?(k===3?.88:.42):.05);
  face(Array.from({length:sides},(_,i)=>vertex(0,i)),.18);
  face(Array.from({length:sides},(_,i)=>vertex(rings.length-1,sides-1-i)),.18);
  return {positions,indices,finish};
}
const delays:Record<string,readonly number[]>={orbit:[.12,.24,0],light:[0,.12,.22,.28,.34,.4],time:[.05,.19,.33,.42],space:[0,.28],mind:[.14,.18,.24,.3,0],connection:[0,.08,.32,.44]};
/** 沿真实扫掠中心线传播；闭合曲线使用周期场，端点与接缝保持连续。 */
export function ribbonBirth(kind:ArtRibbon,variant:number,phase:number){
  const t=Math.max(0,Math.min(1,Number.isFinite(phase)?phase:0));
  let field:number;
  switch(kind){
    case 'orbit':field=variant===0?t:1-t;break;
    case 'light':field=t;break;
    case 'time':field=variant%2===0?t:1-t;break;
    case 'space':field=.5-.5*Math.cos(t*tau*(variant===0?3:1));break;
    case 'mind':field=.5-.5*Math.cos(t*tau*3);break;
    case 'connection':field=variant===0?1-t:t;break;
    case 'bridge':field=2*Math.abs(t-.5);break;
  }
  return .14+.68*field;
}
/** 将局部表面出生时间映射到真实部件的形成时间窗。 */
export function partBirthPhase(kind:string,index:number,birth:number){
  const delay=delays[kind]?.[index]??0;
  const local=Math.max(0,Math.min(1,Number.isFinite(birth)?birth:0));
  return delay+(1-delay)*local;
}
/** 部件以不同节拍形成；终点精确为 1，逆向可复现。 */
export function partFormation(kind:string,index:number,solid:number){
  const delay=delays[kind]?.[index]??0;
  const p=Math.max(0,Math.min(1,((Number.isFinite(solid)?solid:0)-delay)/(1-delay)));
  return p*p*(3-2*p);
}
