import { engineeringSeriesWithLabels, engineeringLabels, type EngineeringLabels, engineeringSteps, scenarios, replayStep, normalizeSandbox, type EngineeringFrame, type Scenario, type SandboxParameters } from './engineering-model.ts';
import type { LabId } from './micro-labs.ts';

type Point = readonly [number,number];
type Edge = readonly [number,number];
type Topology = { positions: readonly Point[]; edges: readonly Edge[] };
/** 四个状态节点的教学拓扑各自独立，不代表真实产品部署架构。 */
export const topologies = {
  appserver: {positions:[[50,17],[82,50],[50,83],[18,50]],edges:[[0,1],[1,2],[2,3],[3,0],[0,2],[1,3]]},
  memrix: {positions:[[22,23],[78,23],[22,77],[78,77]],edges:[[0,1],[1,2],[2,3],[3,1]]},
  framix: {positions:[[22,23],[22,77],[78,23],[78,77]],edges:[[0,1],[1,2],[1,3]]},
  fabric: {positions:[[22,23],[78,23],[78,77],[22,77]],edges:[[0,1],[1,2],[2,3]]},
  mind: {positions:[[22,23],[22,77],[78,77],[78,23]],edges:[[0,1],[1,2],[1,3]]},
  aether: {positions:[[22,77],[22,23],[78,23],[78,77]],edges:[[0,1],[1,2],[2,3],[2,0]]},
} as const satisfies Record<LabId,Topology>;
export const replayModes = scenarios;
export const edgeKey = (from:number,to:number) => from+'-'+to;

/** 矩形节点之间的有向边，避开节点中心；对角线使用轻微弧度。 */
export function topologyPath(from:Point,to:Point) {
  const dx=to[0]-from[0],dy=to[1]-from[1];
  const inset=Math.min(dx===0?Infinity:16/Math.abs(dx),dy===0?Infinity:12/Math.abs(dy));
  const a=[from[0]+dx*inset,from[1]+dy*inset];
  const b=[to[0]-dx*inset,to[1]-dy*inset];
  const bend=dx&&dy?4:0;
  const length=Math.hypot(dx,dy)||1;
  const cx=(a[0]+b[0])/2-dy/length*bend,cy=(a[1]+b[1])/2+dx/length*bend;
  return `M${a[0].toFixed(2)} ${a[1].toFixed(2)} Q${cx.toFixed(2)} ${cy.toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
}

/** 路径由当前离散事件及状态决定；不从显示文案猜测故障或调用关系。 */
export function eventFlow(id:LabId,mode:Scenario,step:number,current:EngineeringFrame,previous:EngineeringFrame, custom?:SandboxParameters) {
  const edges: string[]=[];
  let attention=false;
  const route=(...nodes:number[])=>{for(let i=1;i<nodes.length;i++)edges.push(edgeKey(nodes[i-1],nodes[i]));};
  const naive=custom?custom[1]===1:mode==='compare';
  if(step>0)switch(id){
    case 'appserver':
      if(step===1)route(0,1);
      else if(step===2)route(1,2);
      else if(step===3){route(2,3);attention=custom?custom[0]===1:mode!=='normal';}
      else if(step%3===1)route(3,0);
      else if(step%3===2){if(naive){route(0,2);attention=true;}else route(0,1,3);}
      else if(naive)route(2,3);else route(1,3);
      break;
    case 'memrix':
      if(step%3===0){route(2,3,1);attention=custom?custom[0]<36||custom[1]>0:mode==='fault';}
      else route(0,1,2);
      break;
    case 'framix':
      if(current.active===1){route(0,1,3);attention=true;}else route(0,1,2);
      break;
    case 'fabric':
      if(current.active===3)route(0,1,2,3);else{route(0,1,2);attention=true;}
      break;
    case 'mind':
      if(current.active===3)route(0,1,3);else{route(0,1,2);attention=true;}
      break;
    case 'aether':
      if(current.active===0){route(2,0);attention=true;}
      if(current.trace[step]>previous.trace[step-1])route(2,3);
      if(current.active===2||current.active===0)route(0,1,2);
      else if(current.active===1)route(0,1);
      break;
  }
  // 各分支只追加互异的有向边；全域沙箱测试保护该不变量。
  return {edges,attention};
}

/** 仅在挂载时预计算 39 个离散状态；所有场景共享完整量程，回放不再重复模拟。 */
export function createEngineeringReplayWithLabels(id:LabId, labels:EngineeringLabels, parameters?:SandboxParameters) {
  const custom=parameters?normalizeSandbox(id,parameters):undefined;
  const series=replayModes.map(mode=>Array.from(engineeringSeriesWithLabels(id,labels,mode,engineeringSteps,mode==='compare'?custom:undefined)));
  const all=series.flatMap(states=>states[engineeringSteps].trace);
  const lo=Math.min(...all),hi=Math.max(lo+1,...all);
  // 同一回放中的因果边只生成一次，观测器与历史跳转复用。
  const frames=series[0].map((_,step)=>replayModes.map((mode,i)=>({mode,frame:series[i][step],flow:eventFlow(id,mode,step,series[i][step],series[i][Math.max(0,step-1)],mode==='compare'?custom:undefined)})));
  return {
    lo,hi,
    at(raw:number){
      const step=replayStep(raw);
      return frames[step];
    },
    history(mode:Scenario,step:number){return series[replayModes.indexOf(mode)].slice(0,step+1);},
  };
}

/** 构建端和纯模型调用仍使用完整固定指标契约。 */
export function createEngineeringReplay(id:LabId,parameters?:SandboxParameters){
  return createEngineeringReplayWithLabels(id,engineeringLabels[id],parameters);
}
