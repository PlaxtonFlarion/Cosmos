import { captureExperiment,compareExperiment,encodeExperiment,observationFrame,observationEvents,type Experiment } from './engineering-observation.ts';
import type { createEngineeringReplay } from './engineering-topology.ts';
import type { LabId } from './micro-labs.ts';

/** 只在观测面板展开时更新固定事件槽位，不启动新的计时器。 */
export function mountObservation(root:HTMLElement,id:LabId,read:()=>{experiment:Experiment;replay:ReturnType<typeof createEngineeringReplay>},restore:(experiment:Experiment)=>void,seek:(step:number)=>void,signal:AbortSignal){
  const details=root.querySelector<HTMLDetailsElement>('[data-observatory]');
  if(!details)return;
  const panel=details;
  const find=<T extends Element=HTMLElement>(name:string)=>panel.querySelector<T>('[data-observe-'+name+']');
  const rows=Array.from(panel.querySelectorAll<HTMLElement>('[data-observe-row]')).map(row=>({row,button:row.querySelector('button'),event:row.querySelector('[data-observe-event]'),point:row.querySelector('[data-observe-point]')}));
  const metrics=Array.from(panel.querySelectorAll('[data-observe-metric]')).map(row=>Array.from(row.querySelectorAll('th,td')));
  const filter=find<HTMLInputElement>('filter'),status=find('status'),restoreButton=find<HTMLButtonElement>('restore');
  const diff=find('diff'),link=find('link'),url=find<HTMLInputElement>('url');
  let snapshot:ReturnType<typeof captureExperiment>|undefined;
  const put=(node:Element|null|undefined,value:string)=>{if(node&&node.textContent!==value)node.textContent=value;};
  function describe(experiment:Experiment){return ['A','B','C'][['normal','fault','compare'].indexOf(experiment.mode)]+' · 第 '+experiment.step+' 步'+(experiment.parameters?' · 沙箱 '+experiment.parameters.join(' / '):' · 预设');}
  function render(){
    if(!panel.open)return;
    const {experiment,replay}=read();
    const events=observationEvents(replay,experiment);
    let shown=0;
    rows.forEach(({row,button,event,point},i)=>{
      const item=events[i];
      row.hidden=!item||!!filter?.checked&&!item.attention;
      if(!item)return;
      if(!row.hidden)shown++;
      put(event,item.event);
      put(point,(item.attention?'关注 · ':'')+Number(item.value.toFixed(3)));
      button?.setAttribute('aria-current',i===experiment.step?'step':'false');
      row.classList.toggle('is-attention',item.attention);
    });
    put(find('count'),'已发生 '+events.length+' 条 · 显示 '+shown+' 条');
    if(diff)diff.hidden=!snapshot;
    if(restoreButton)restoreButton.disabled=!snapshot;
    if(snapshot){
      const result=compareExperiment(snapshot,observationFrame(replay,experiment).frame);
      put(find('context'),describe(snapshot.experiment)+' → '+describe(experiment));
      put(find('delta'),snapshot.trend+'：'+Number(snapshot.value.toFixed(3))+' → '+Number(observationFrame(replay,experiment).frame.trace.at(-1)!.toFixed(3))+'（变化 '+(result.delta>0?'+':'')+result.delta+'）');
      result.metrics.forEach((metric,i)=>{const cells=metrics[i];if(!cells)return;put(cells[0],metric.label);put(cells[1],metric.before);put(cells[2],metric.after);cells[2]?.classList.toggle('is-changed',metric.changed);});
    }
  }
  find('capture')?.addEventListener('click',()=>{
    const {experiment,replay}=read();
    snapshot=captureExperiment(experiment,observationFrame(replay,experiment).frame);
    put(status,'已捕获当前步骤快照。');render();
  },{signal});
  restoreButton?.addEventListener('click',()=>{if(snapshot){restore(snapshot.experiment);put(status,'已恢复快照参数及步骤。');}},{signal});
  find('share')?.addEventListener('click',()=>{
    if(!url||!link)return;
    const address=new URL(location.href);
    address.search='';
    address.searchParams.set('experiment',encodeExperiment(id,read().experiment));
    address.hash='mechanisms';
    url.value=address.href;link.hidden=false;
    put(status,'已生成当前实验配置链接。');
  },{signal});
  find('copy')?.addEventListener('click',async()=>{
    if(!url)return;
    try{await navigator.clipboard.writeText(url.value);put(status,'链接已复制。');}
    catch{url.focus();url.select();put(status,'请复制已选中的链接。');}
  },{signal});
  filter?.addEventListener('change',render,{signal});
  panel.addEventListener('toggle',render,{signal});
  rows.forEach(({button},i)=>button?.addEventListener('click',()=>seek(i),{signal}));
  return {render};
}
