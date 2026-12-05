/** 六枚标识的实体轮廓：正交扫掠截面、收尖端部与多层切割晶体。 */
type Vec = readonly [number,number,number];
type MeshData = {positions:number[];indices:number[];pathPhase?:number[]};
type Section = readonly [width:number,depth:number,exponent:number];
type Ribbon = {center:(t:number)=>Vec;closed:boolean;segments:number;width:number;depth:number;twist?:number;taper?:number;profile?:(t:number)=>Section};
const tau=2*Math.PI;
const unit=(v:Vec):Vec=>{const l=Math.hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l];};
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rounded=(v:number,power:number)=>Math.sign(v)*Math.abs(v)**power;

/** 沿真实中心线的切向构造正交截面，避免非圆轨道的径向截面挤压。 */
export function sweepRibbon({center,closed,segments,width,depth,twist=0,taper=0,profile}:Ribbon):MeshData {
  const sides=12,rings=closed?segments:segments+1;
  const positions:number[]=[],indices:number[]=[],pathPhase:number[]=[];
  for(let i=0;i<rings;i++){
    const t=i/segments,p=center(t),a=center(t-.0001),b=center(t+.0001);
    const tangent=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
    const radial=unit(cross(tangent,Math.abs(tangent[2])>.99?[0,1,0]:[0,0,1]));
    const vertical=cross(radial,tangent);
    const roll=twist*t*tau,c=Math.cos(roll),s=Math.sin(roll);
    const taperScale=closed?1:1-taper*Math.abs(2*t-1)**5;
    const [w,d,exponent]=profile?.(t)??[1,1,.58];
    for(let j=0;j<sides;j++){
      const angle=tau*j/sides,u=rounded(Math.cos(angle),exponent)*width*w*.5*taperScale,v=rounded(Math.sin(angle),exponent)*depth*d*.5*taperScale;
      const x=u*c-v*s,y=u*s+v*c;
      positions.push(p[0]+radial[0]*x+vertical[0]*y,p[1]+radial[1]*x+vertical[1]*y,p[2]+radial[2]*x+vertical[2]*y);
      pathPhase.push(t);
    }
  }
  for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides,c=((i+1)%rings)*sides+j,d=((i+1)%rings)*sides+(j+1)%sides;
    indices.push(a,c,b,b,c,d);
  }
  if(!closed){
    const first=positions.length/3;positions.push(...positions.slice(0,sides*3));
    const last=positions.length/3;positions.push(...positions.slice(segments*sides*3,(segments+1)*sides*3));
    for(let j=0;j<sides;j++)pathPhase.push(0);
    for(let j=0;j<sides;j++)pathPhase.push(1);
    for(let j=1;j<sides-1;j++)indices.push(first,first+j,first+j+1,last,last+j+1,last+j);
  }
  return {positions,indices,pathPhase};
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
/** 七类曲线（其中连接桥为 Aether 的独立部件），每类保留不同的轮廓语言。 */
export function artRibbon(kind:ArtRibbon,variant=0):MeshData {
  const sculpt=(ribbon:Ribbon)=>sweepRibbon({...ribbon,profile:t=>ribbonSection(kind,variant,t)});
  switch(kind){
    case 'orbit':return sculpt({center:t=>{const a=t*Math.PI*1.78+variant*Math.PI;return [.99*Math.cos(a),.83*Math.sin(a),.13*Math.sin(2*a)];},closed:false,segments:88,width:variant?.19:.28,depth:.13,twist:variant?-.35:.35,taper:.68});
    case 'light':return sculpt({center:t=>{const a=-1.1+t*Math.PI*1.18;return [.93*Math.cos(a),.93*Math.sin(a),.08*Math.sin(a*2)];},closed:false,segments:56,width:.095,depth:.055,taper:.72});
    case 'time':return sculpt({center:t=>{const a=.13+t*Math.PI*1.84;return [.70*rounded(Math.cos(a),.38),.70*rounded(Math.sin(a),.38),.045*Math.sin(a*2)];},closed:false,segments:96,width:.22,depth:.115,taper:.32});
    case 'space':return variant===0?sculpt({center:t=>{const a=t*tau,r=.72+.25*Math.cos(3*a);return [r*Math.cos(2*a),r*Math.sin(2*a),.34*Math.sin(3*a)];},closed:true,segments:144,width:.20,depth:.105,twist:1}):sculpt({center:t=>{const a=t*tau;return [.43*Math.cos(a),.43*Math.sin(a),.055*Math.sin(3*a)];},closed:true,segments:72,width:.075,depth:.065});
    case 'mind':return sculpt({center:t=>{const a=t*tau,r=.43+.06*Math.cos(3*a);return [r*Math.cos(a),r*Math.sin(a),.055*Math.sin(3*a)];},closed:true,segments:72,width:.13,depth:.16,twist:0});
    case 'connection':return sculpt({center:t=>{const a=.45+t*Math.PI*1.58+variant*Math.PI;return [.60*Math.cos(a),.58*Math.sin(a),.09*Math.sin(a*2)];},closed:false,segments:80,width:.25,depth:.145,twist:variant?-.25:.25,taper:.62});
    case 'bridge':return sculpt({center:t=>[1.5*(t-.5),.20*Math.sin(t*tau),.10*Math.sin(t*Math.PI)],closed:false,segments:48,width:.115,depth:.085,taper:.50});
  }
}
/** 多层切割晶体：宽肩、斜切腰部与两个截断端面，独立面法线保留棱线。 */
export function cutCrystal(radius:number,top:number,bottom:number,sides:number):MeshData {
  const rings=[[-bottom,.28],[-bottom*.53,.78],[0,1],[top*.56,.83],[top,.34]];
  const vertex=(ring:number,i:number):Vec=>{const [y,r]=rings[ring],a=tau*i/sides+Math.PI/2;return [Math.cos(a)*radius*r,y,Math.sin(a)*radius*r];};
  const positions:number[]=[],indices:number[]=[];
  const face=(vertices:Vec[])=>{const start=positions.length/3;for(const p of vertices)positions.push(...p);for(let i=1;i<vertices.length-1;i++)indices.push(start,start+i,start+i+1);};
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<sides;i++)face([vertex(k,i),vertex(k+1,i),vertex(k+1,i+1),vertex(k,i+1)]);
  face(Array.from({length:sides},(_,i)=>vertex(0,i)));
  face(Array.from({length:sides},(_,i)=>vertex(rings.length-1,sides-1-i)));
  return {positions,indices};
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
