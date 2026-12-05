import { engineeringFrame, type Scenario } from './engineering-model.ts';
import { encodeExperiment } from './engineering-observation.ts';

/** 构建期知识镜头直接读取既有合成模型；不建立第二套任务状态机。 */
export function orderSnapshot(mode:Scenario,step:number){
  const frame=engineeringFrame('appserver',mode,step);
  return {mode,step,identity:frame.nodes[0],record:frame.nodes[1],effects:Number(frame.metrics[0].value),deduplicated:Number(frame.metrics[1].value),receipt:frame.metrics[2].value,event:frame.event,
    href:'/microcosm/appserver/?experiment='+encodeURIComponent(encodeExperiment('appserver',{mode,step}))+'#mechanisms'};
}
export const identitySnapshots=[orderSnapshot('fault',2),orderSnapshot('fault',5),orderSnapshot('compare',5)] as const;
export const stateSnapshots=[0,1,2,3,4,5,6].map(step=>orderSnapshot('fault',step));
