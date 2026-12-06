import type {SceneKeyframes} from './narrative-keyframes.ts';
import { sampleNarrativeTrack } from './narrative-progress.ts';

/** 群星之间的通路为艺术隐喻，不表示实际设备拓扑。 */
export const connectionStars = [
  { x: 56, y: 123 }, { x: 151, y: 49 }, { x: 160, y: 189 },
  { x: 291, y: 83 }, { x: 321, y: 178 }, { x: 427, y: 112 },
] as const;
export const connectionLinks = [
  { from: 0, to: 1, x: 82, y: 48 }, { from: 0, to: 2, x: 90, y: 194 },
  { from: 1, to: 3, x: 218, y: 34 }, { from: 2, to: 4, x: 235, y: 222 },
  { from: 3, to: 5, x: 371, y: 50 }, { from: 4, to: 5, x: 409, y: 190 },
  { from: 3, to: 4, x: 265, y: 143 },
] as const;
export const connectionPresets = {
  isolation: [0, 0, 0, 0, 0, 0, 0],
  discovery: [.65, .35, 0, 0, 0, 0, 0],
  connection: [1, 1, 1, .7, .4, 0, 0],
  collaboration: [1, 1, 1, 1, 1, 1, 1],
} as const;
export type ConnectionStage = keyof typeof connectionPresets;
export const connectionStages = /* @__PURE__ */ Object.keys(connectionPresets) as ConnectionStage[];

export type ConnectionGeometry={stars:readonly {x:number;y:number}[];links:readonly {from:number;to:number;x:number;y:number}[]};
export type ConnectionKeyframe=ConnectionGeometry & {reaches:readonly number[]};
const geometry={stars:connectionStars,links:connectionLinks};
export const connectionKeyframes={stages:connectionStages,frames:/* @__PURE__ */ connectionStages.map(stage=>({...geometry,reaches:connectionPresets[stage]}))};

/** 在固定二次曲线上求信号前沿，保证静态与连续画面一致。 */
function linkFrame(geometry:ConnectionGeometry,index:number,reach:number){
  const link=geometry.links[index],a=geometry.stars[link.from],b=geometry.stars[link.to];
  const u = 1 - reach;
  const x = u * u * a.x + 2 * u * reach * link.x + reach * reach * b.x;
  const y = u * u * a.y + 2 * u * reach * link.y + reach * reach * b.y;
  const cx = u * a.x + reach * link.x;
  const cy = u * a.y + reach * link.y;
  return {
    reach, x, y,
    path: `M${a.x} ${a.y} Q${cx.toFixed(3)} ${cy.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)}`,
    opacity: Math.min(1, reach * 8),
  };
}
export function connectionField(stage: ConnectionStage) {
  return { stage, links: connectionPresets[stage].map((reach, i) => linkFrame(geometry,i,reach)) };
}
export function connectionFieldAt(progress:number){return interpolateConnection(connectionKeyframes,progress);}
export function interpolateConnection<S extends string>(track:SceneKeyframes<ConnectionKeyframe,S>,progress:number){
  const {stage,a,b,mix}=sampleNarrativeTrack(track.stages,(_,i)=>track.frames[i],progress);
  return {stage,links:a.reaches.map((reach,i)=>linkFrame(a,i,mix(reach,b.reaches[i])))};
}

/** 星域收到信号时逐渐亮起；仅源星响应发出的通路。 */
export function connectionLights(frame: { links: { reach: number }[] }) {
  return connectionLightsFor(geometry,frame);
}
export function connectionLightsFor(geometry:ConnectionGeometry,frame:{links:{reach:number}[]}){
  const strengths=geometry.stars.map(()=>0);
  geometry.links.forEach((link, i) => {
    const reach = frame.links[i].reach;
    strengths[link.to] = Math.max(strengths[link.to], reach ** 4);
    if (link.from === 0) strengths[0] = Math.max(strengths[0], reach);
  });
  return strengths.map(strength => .24 + .76 * strength);
}
