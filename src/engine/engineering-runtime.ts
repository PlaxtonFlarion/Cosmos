import { mountObservation } from './engineering-observatory.ts';
import { decodeExperiment,type Experiment } from './engineering-observation.ts';
import { createEngineeringReplay,replayModes } from './engineering-topology.ts';
import { engineeringSteps,sandboxControls,normalizeSandbox,type Scenario } from './engineering-model.ts';
import type { LabId } from './micro-labs.ts';

/** 离散事件不需要永久动画循环；图表坐标以完整当前场景为固定范围，回放不抖动。 */
export function mountEngineering(root:HTMLElement){
  const slug=root.dataset.engineering as LabId;
  const picker=root.querySelector<HTMLSelectElement>('[data-engineering-scenario]');
  const slider=root.querySelector<HTMLInputElement>('[data-engineering-step]');
  const play=root.querySelector<HTMLButtonElement>('[data-engineering-play]');
  const prev=root.querySelector<HTMLButtonElement>('[data-engineering-prev]');
  const next=root.querySelector<HTMLButtonElement>('[data-engineering-next]');
  const count=root.querySelector<HTMLElement>('[data-engineering-count]');
  const log=root.querySelector<HTMLOListElement>('[data-engineering-log]');
  const path=root.querySelector<SVGPathElement>('[data-engineering-chart]');
  const baseline=root.querySelector<SVGPathElement>('[data-engineering-baseline]');
  const dot=root.querySelector<SVGCircleElement>('[data-engineering-dot]');
  if(!picker||!slider||!play||!prev||!next||!count||!log||!path||!baseline||!dot)return;
  const select=picker,input=slider,playButton=play,previous=prev,following=next,counter=count,events=log,chart=path,base=baseline,marker=dot;
  const states=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-state]'));
  const nodes=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-engineering-node]'));
  const edges=Array.from(root.querySelectorAll<SVGPathElement>('[data-engineering-edge]'));
  const pulses=Array.from(root.querySelectorAll<SVGPathElement>('[data-causal-pulse]'));
  const causalCount=root.querySelector('[data-causal-count]');
  // 仅视觉相位连续变化；任务效果仍由原有离散事件模型决定。
  function phase(value:number,animate=false){
    for(const pulse of pulses){
      pulse.getAnimations().forEach(animation=>animation.cancel());
      const offset=String(-94*value);
      pulse.setAttribute('stroke-dashoffset',offset);
      if(animate&&pulse.getAttribute('visibility')==='visible')pulse.animate([{strokeDashoffset:'0'},{strokeDashoffset:'-94'}],{duration:520,fill:'none'});
    }
  }
  const route=root.querySelector<HTMLElement>('[data-engineering-route]');
  const routeStatus=root.querySelector<HTMLElement>('[data-engineering-route-status]');
  const compare=root.querySelector<HTMLInputElement>('[data-engineering-compare]');
  const comparisons=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-comparison]'));
  const otherPaths=Array.from(root.querySelectorAll<SVGPathElement>('[data-engineering-other]'));
  const legend=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-legend]'));
  const comparisonCells=Array.from(root.querySelectorAll<HTMLTableCellElement>('[data-comparison-cell]'));
  const headings=Array.from(root.querySelectorAll<HTMLElement>('[data-comparison-heading]'));
  const inspectorTitle=root.querySelector<HTMLElement>('[data-inspector-title]');
  const inspectorState=root.querySelector<HTMLElement>('[data-inspector-state]');
  const inspectorNote=root.querySelector<HTMLElement>('[data-inspector-note]');
  const inspectorInvariant=root.querySelector<HTMLElement>('[data-inspector-invariant]');
  let replay=createEngineeringReplay(slug);
  const sandbox=root.querySelector<HTMLInputElement>('[data-sandbox-enabled]');
  const fieldset=root.querySelector<HTMLFieldSetElement>('[data-sandbox-fields]');
  const knobs=Array.from(root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-sandbox-param]'));
  const outputs=Array.from(root.querySelectorAll<HTMLOutputElement>('[data-sandbox-value]'));
  const spec=sandboxControls[slug];
  const option=select.querySelector<HTMLOptionElement>('option[value=compare]');
  const legendName=root.querySelector<HTMLElement>('[data-engineering-legend-name=compare]');
  const heading=root.querySelector<HTMLElement>('[data-comparison-heading=compare]');
  const original=option?.textContent??'';
  let lastSandboxKey='false';
  let inspected=0;
  const labels=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-label]'));
  const values=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-value]'));
  const upper=root.querySelector<SVGTextElement>('[data-engineering-upper]');
  const lower=root.querySelector<SVGTextElement>('[data-engineering-lower]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const life=new AbortController(),{signal}=life;
  let scenario:Scenario='normal',step=0,playing=false,timer:number|undefined,visible=false;
  const put=(node:Element|undefined|null,text:string)=>{if(node&&node.textContent!==text)node.textContent=text;};
  function readExperiment():Experiment {
    return {mode:scenario,step,...(sandbox?.checked?{parameters:normalizeSandbox(slug,[Number(knobs[0]?.value),Number(knobs[1]?.value)])}:{})};
  }
  const observation=mountObservation(root,slug,()=>({experiment:readExperiment(),replay}),restoreExperiment,seek,signal);
  function restoreExperiment(experiment:Experiment){
    pause();
    scenario=experiment.mode;select.value=scenario;step=experiment.step;
    if(sandbox)sandbox.checked=!!experiment.parameters;
    knobs.forEach((knob,i)=>knob.value=String(experiment.parameters?.[i]??spec[i].initial));
    syncSandbox(false);
  }
  function inspect(){
    const node=nodes[inspected];
    if(!node)return;
    nodes.forEach((item,i)=>{const value=String(i===inspected);if(item.getAttribute('aria-pressed')!==value)item.setAttribute('aria-pressed',value);});
    put(inspectorTitle,(node.dataset.nodeTitle??'')+' · '+(node.dataset.nodeRole??''));
    put(inspectorState,states[inspected]?.textContent??'');
    put(inspectorNote,node.dataset.nodeNote??'');
    put(inspectorInvariant,node.dataset.nodeInvariant??'');
  }
  function render(){
    const samples=replay.at(step);
    const selected=samples[replayModes.indexOf(scenario)];
    const f=selected.frame;
    const {lo,hi}=replay;
    const showComparison=compare?.checked??false;
    comparisons.forEach(node=>node.hidden=!showComparison);
    const y=(v:number)=>108-(v-lo)/(hi-lo)*90;
    const x=(i:number)=>24+i/engineeringSteps*440;
    states.forEach((node,i)=>put(node,f.nodes[i]));
    const visited=new Set(selected.flow.edges.flatMap(key=>key.split('-').map(Number)));
    nodes.forEach((node,i)=>node.classList.toggle('is-active',step===0?i===0:visited.has(i)));
    edges.forEach(edge=>{
      const active=selected.flow.edges.includes(edge.dataset.engineeringEdge??'');
      edge.classList.toggle('is-active',active);
      edge.classList.toggle('needs-attention',active&&selected.flow.attention);
    });
    for(const pulse of pulses)pulse.setAttribute('visibility',selected.flow.edges.includes(pulse.dataset.causalPulse??'')?'visible':'hidden');
    put(causalCount,f.metrics[0].value);
    phase(1,playing&&!motion.matches);
    put(routeStatus,step===0?'等待事件':selected.flow.attention?'需关注 / 分支':'当前数据流');
    put(route,selected.flow.edges.length?selected.flow.edges.map(key=>{
      const [from,to]=key.split('-').map(Number);
      return (nodes[from]?.dataset.nodeTitle??'')+' → '+(nodes[to]?.dataset.nodeTitle??'');
    }).join(' · '):'当前无事件流转');
    inspect();
    f.metrics.forEach((m,i)=>{put(labels[i],m.label);put(values[i],m.value);});
    const line=(trace:number[])=>trace.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
    chart.setAttribute('d',line(f.trace));
    otherPaths.forEach((path,i)=>{
      path.setAttribute('d',line(samples[i].frame.trace));
      path.setAttribute('visibility',showComparison&&samples[i].mode!==scenario?'visible':'hidden');
    });
    legend.forEach(node=>node.classList.toggle('is-current',node.dataset.engineeringLegend===scenario));
    headings.forEach(node=>node.classList.toggle('is-current',node.dataset.comparisonHeading===scenario));
    comparisonCells.forEach(cell=>{
      const [mode,index]=(cell.dataset.comparisonCell??'').split('-');
      const sample=samples.find(item=>item.mode===mode);
      if(sample)put(cell,sample.frame.metrics[Number(index)].value);
      cell.classList.toggle('is-current',mode===scenario);
    });
    base.setAttribute('d','M24 '+y(f.trace[0]).toFixed(2)+' H464');
    marker.setAttribute('cx',String(x(step)));marker.setAttribute('cy',String(y(f.trace[step])));
    put(upper,hi.toFixed(1));put(lower,lo.toFixed(1));
    chart.ownerSVGElement?.setAttribute('aria-label',f.trend+'：'+(showComparison?samples:[selected]).map(s=>String.fromCharCode(65+replayModes.indexOf(s.mode))+' '+s.frame.trace.map(v=>v.toFixed(1)).join('，')).join('；'));
    const rows=[];
    const history=replay.history(scenario,step);
    for(let i=Math.max(0,step-3);i<=step;i++){
      const li=document.createElement('li'),number=document.createElement('span');
      number.textContent=String(i).padStart(2,'0');li.append(number,document.createTextNode(history[i].event));rows.push(li);
    }
    events.replaceChildren(...rows);
    input.value=String(step);put(counter,step+' / '+engineeringSteps);
    input.setAttribute('aria-valuetext','第 '+step+' 步：'+f.event);
    previous.disabled=step===0;following.disabled=step===engineeringSteps;
    root.dataset.engineeringMode=scenario;root.dataset.engineeringPosition=String(step);
    observation?.render();
  }
  function pause(){
    if(timer!==undefined)window.clearTimeout(timer);
    timer=undefined;playing=false;phase(1);put(playButton,'运行');playButton.setAttribute('aria-pressed','false');
  }
  function seek(value:number){pause();step=Math.max(0,Math.min(engineeringSteps,Math.round(value)));render();}
  function tick(){
    timer=undefined;
    if(!playing||document.hidden||!visible||motion.matches||signal.aborted){pause();return;}
    step++;render();
    if(step>=engineeringSteps)pause();else timer=window.setTimeout(tick,600);
  }
  playButton.addEventListener('click',()=>{
    if(playing){pause();return;}
    if(motion.matches||document.hidden||!visible)return;
    if(step===engineeringSteps){step=0;render();}
    playing=true;put(playButton,'暂停');playButton.setAttribute('aria-pressed','true');timer=window.setTimeout(tick,600);
  },{signal});
  previous.addEventListener('click',()=>seek(step-1),{signal});
  following.addEventListener('click',()=>seek(step+1),{signal});
  root.querySelector('[data-engineering-reset]')?.addEventListener('click',()=>seek(0),{signal});
  input.addEventListener('input',()=>seek(input.valueAsNumber),{signal});
  // 图面拖动复用同一离散事件时钟；同一步内不重复重绘，触屏保留原生滚动。
  const surface=chart.ownerSVGElement;
  function scrub(event:PointerEvent){
    if(!surface)return;
    const rect=surface.getBoundingClientRect();
    if(!rect.width)return;
    const raw=Math.max(0,Math.min(engineeringSteps,((event.clientX-rect.left)/rect.width*480-24)/440*engineeringSteps));
    const target=Math.round(raw);
    if(target!==step)seek(target);else pause();
    if(!motion.matches)phase(Math.max(0,Math.min(1,raw-target+.5)));
  }
  surface?.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.pointerType==='touch')return;
    surface.setPointerCapture(event.pointerId);scrub(event);
  },{signal});
  surface?.addEventListener('pointermove',event=>{if(surface.hasPointerCapture(event.pointerId))scrub(event);},{signal});
  surface?.addEventListener('lostpointercapture',()=>phase(1),{signal});
  select.addEventListener('change',()=>{scenario=select.value as Scenario;seek(0);},{signal});
  function syncSandbox(activate:boolean){
    pause();
    const enabled=sandbox?.checked??false;
    const values=normalizeSandbox(slug,[Number(knobs[0]?.value),Number(knobs[1]?.value)]);
    knobs.forEach((knob,i)=>{knob.value=String(values[i]);put(outputs[i],spec[i].choices?.[values[i]]??(values[i]+spec[i].unit));});
    if(fieldset)fieldset.disabled=!enabled;
    put(option,enabled?'自定义实验':original);
    put(legendName,'C / '+(enabled?'自定义实验':original));
    if(heading)heading.title=enabled?'自定义实验':original;
    const key=enabled?values.join(':'):'false';
    if(key!==lastSandboxKey){replay=createEngineeringReplay(slug,enabled?values:undefined);lastSandboxKey=key;}
    if(enabled&&activate){scenario='compare';select.value='compare';}
    root.dataset.sandboxActive=String(enabled);
    render();
  }
  sandbox?.addEventListener('change',()=>syncSandbox(true),{signal});
  knobs.forEach(knob=>knob.addEventListener(knob instanceof HTMLSelectElement?'change':'input',()=>syncSandbox(true),{signal}));
  root.querySelector('[data-sandbox-defaults]')?.addEventListener('click',()=>{
    knobs.forEach((knob,i)=>knob.value=String(spec[i].initial));
    syncSandbox(true);
  },{signal});
  compare?.addEventListener('change',()=>{pause();render();},{signal});
  nodes.forEach((node,i)=>{node.disabled=false;node.addEventListener('click',()=>{inspected=i;inspect();},{signal});});
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(!visible)pause();});
  observer.observe(root);
  function syncMotion(){pause();playButton.disabled=motion.matches;}
  motion.addEventListener('change',syncMotion,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},{signal});
  window.addEventListener('pagehide',event=>{pause();if(!event.persisted){observer.disconnect();life.abort();}},{signal});
  syncMotion();
  const requested=decodeExperiment(slug,new URLSearchParams(location.search).get('experiment'));
  if(requested)restoreExperiment(requested);else render();
  root.querySelectorAll<HTMLElement>('[data-engineering-controls]').forEach(c=>c.hidden=false);
}
