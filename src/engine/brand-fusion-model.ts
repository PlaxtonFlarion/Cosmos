/** 独立拓扑之间采用固定三角面槽位，而非伪造顶点一一对应。 */
export const fusionCount=240;
const smooth=(raw:number)=>{const p=Math.max(0,Math.min(1,raw));return p*p*(3-2*p);};
export function fusionPhase(raw:number){
  const p=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0;
  const mix=smooth((p-.18)/.64);
  return {mix,arc:mix===0||mix===1?0:Math.sin(Math.PI*mix),source:1-smooth(p/.34),target:smooth((p-.66)/.34),opacity:smooth(p/.22)*(1-smooth((p-.78)/.22))};
}
/** 每个槽位固定的实际面索引；按部件轮换，并均匀覆盖各部件索引区间。 */
export function fusionFace(slot:number,parts:number,faces:number){
  const part=slot%parts,rank=Math.floor(slot/parts),count=Math.ceil((fusionCount-part)/parts);
  return Math.min(faces-1,Math.floor((rank+.5)/count*faces));
}
