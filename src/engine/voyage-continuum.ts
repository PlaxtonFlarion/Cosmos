import {continuumBetween} from './voyage-continuum-model.ts';
export {continuumProgress} from './voyage-continuum-model.ts';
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
  'memrix-framix':[light,time],
  'framix-mind':[time,mind],
  'mind-aether':[mind,connection],
  'aether-fabric':[connection,space],
  'fabric-appserver':[space,orbit],
} as const satisfies Record<string,Cut>;
export type ContinuumId=keyof typeof cuts;
export function isContinuumId(id:string|undefined):id is ContinuumId{
  return typeof id==='string'&&Object.hasOwn(cuts,id);
}
/** 构建端与模型测试共享的唯一六章几何数据。 */
export function continuumFrame(id:ContinuumId,raw:number){
  return continuumBetween(...cuts[id],raw);
}
