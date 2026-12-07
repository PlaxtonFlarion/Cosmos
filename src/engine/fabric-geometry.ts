/** Fabric 数学教学模型。输入为有限合成分量，不调用真实 Embedding。 */
export type Vec2=readonly [number,number];
export type Vec3=readonly [number,number,number];
type Metrics=readonly [string,string,string];
const fmt=(v:number)=>String(Number(v.toFixed(3)));
const tuple=(v:readonly number[])=>'('+v.join(', ')+')';
export function cosine(a:Vec2,b:Vec2):number|null{
  const na=Math.hypot(...a),nb=Math.hypot(...b);
  return na&&nb?Math.max(-1,Math.min(1,(a[0]/na)*(b[0]/nb)+(a[1]/na)*(b[1]/nb))):null;
}
export function projectionDistance(a:Vec3,b:Vec3){
  const dx=a[0]-b[0],dy=a[1]-b[1],dz=a[2]-b[2];
  return {original:Math.hypot(dx,dy,dz),projected:Math.hypot(dx,dy)};
}
export type GeometryCase=Readonly<{id:string;choice:string;result:string;note:string;labels:Metrics;values:Metrics;a:Vec2;b:Vec2;depth?:readonly [number,number]}>;
function representation(id:string,choice:string,b:Vec2):GeometryCase{
 const a:Vec2=[2,1],length=Math.hypot(...b);
 return {id,choice,a,b,result:'终点 '+tuple(b),note:'参考向量为 '+tuple(a)+'。当前向量的长度为 '+fmt(length)+'；分量与尺度共同确定向量。',labels:['横向分量','纵向分量','欧氏长度'],values:[fmt(b[0]),fmt(b[1]),fmt(length)]};
}
function projection(id:string,choice:string,b:Vec3):GeometryCase{
 const a:Vec3=[1,1,0],d=projectionDistance(a,b);
 return {id,choice,a:[a[0],a[1]],b:[b[0],b[1]],depth:[a[2],b[2]],result:d.original>0&&d.projected===0?'投影重合，原向量不同':d.original===0?'原向量相同':'投影仍可区分',note:'原始 A '+tuple(a)+'；B '+tuple(b)+'。只保留 x、y，舍弃 z。',labels:['原空间距离','投影距离','舍弃维度'],values:[fmt(d.original),fmt(d.projected),'1']};
}
function similarity(id:string,choice:string,b:Vec2):GeometryCase{
 const a:Vec2=[2,0],dot=a[0]*b[0]+a[1]*b[1],score=cosine(a,b);
 return {id,choice,a,b,result:score===null?'余弦未定义':'余弦 '+fmt(score),note:score===null?'B 为零向量，不存在单位方向；不能用零分替代未定义。':'单位方向的内积为 '+fmt(score)+'；原始内积还受向量长度影响。',labels:['原始内积','B 向量长度','余弦相似度'],values:[fmt(dot),fmt(Math.hypot(...b)),score===null?'未定义':fmt(score)]};
}
export const fabricGeometry={
 'vector-representation':[representation('base','基准分量',[2,1]),representation('scale','等比例缩放',[4,2]),representation('change','改变一个分量',[2,3])],
 'high-dimensions':[projection('same','原向量相同',[1,1,0]),projection('hidden','仅第三维变化',[1,1,3]),projection('visible','可见分量变化',[4,1,3])],
 similarity:[similarity('aligned','同方向',[4,0]),similarity('orthogonal','垂直方向',[0,3]),similarity('opposite','反方向',[-3,0]),similarity('lower','下半平面斜向',[2,-2]),similarity('zero','零向量',[0,0])],
} as const;
