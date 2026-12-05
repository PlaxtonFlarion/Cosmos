/** 五组匹配剪辑的同拓扑曲线。坐标为 800×160 艺术画幅，不表示物理尺度。 */
type Curve=readonly [number,number,number,number,number,number,number,number];
type Shape=readonly [Curve,Curve,Curve,Curve];
type Cut=readonly [Shape,Shape];
const curve=(y0:number,y1:number,y2:number,y3:number):Curve=>[-40,y0,240,y1,560,y2,840,y3];
const orbit:Shape=[curve(80,-35,195,80),curve(42,155,-5,118),curve(125,-25,165,36),curve(65,130,30,95)];
const light:Shape=[curve(80,80,25,8),curve(80,80,57,54),curve(80,80,103,106),curve(80,80,135,152)];
const time:Shape=[
  [-40,80,180,80,210,10,255,15],
  [150,80,330,80,340,145,385,145],
  [280,80,460,80,470,10,515,15],
  [410,80,590,80,600,145,645,145],
];
const space:Shape=[curve(24,160,-20,24),curve(62,-50,210,62),curve(100,220,-60,100),curve(138,0,180,138)];
const mind:Shape=[curve(80,80,80,10),curve(80,80,80,57),curve(80,80,80,103),curve(80,80,80,150)];
const connection:Shape=[
  [-40,80,165,-45,300,-45,400,80],
  [-40,80,165,205,300,205,400,80],
  [400,80,500,-45,635,-45,840,80],
  [400,80,500,205,635,205,840,80],
];
const cuts={
  'appserver-memrix':[orbit,light],
  'memrix-framix':[light,time],
  'framix-fabric':[time,space],
  'fabric-mind':[space,mind],
  'mind-aether':[mind,connection],
} as const satisfies Record<string,Cut>;
export type ContinuumId=keyof typeof cuts;
export function isContinuumId(id:string|undefined):id is ContinuumId{
  return typeof id==='string'&&Object.hasOwn(cuts,id);
}
const clamp=(p:number)=>Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
/** 对齐整段可见区的进入与离开；无历史帧或方向依赖。 */
export function continuumProgress(top:number,height:number,viewport:number){
  if(![top,height,viewport].every(Number.isFinite)||height<=0||viewport<=0)return 0;
  return clamp((viewport-top)/(viewport+height));
}
export function continuumFrame(id:ContinuumId,raw:number){
  const p=clamp(raw),e=p*p*(3-2*p),pulse=4*p*(1-p);
  const [from,to]=cuts[id];
  const paths=from.map((a,i)=>{
    const b=to[i];
    const n=a.map((value,j)=>Math.round((value+(b[j]-value)*e)*100)/100);
    return 'M'+n[0]+' '+n[1]+' C'+n.slice(2).join(' ');
  });
  // 光迹跨越整条曲线；以 pathLength=1 表示归一化弧长。
  return {paths,mix:e,pulse,travel:p*1.4-.2};
}
