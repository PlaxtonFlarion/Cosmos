import { engineeringFrame,engineeringSteps,type Scenario } from './engineering-model.ts';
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
  const signalDot=root.querySelector<SVGCircleElement>('[data-engineering-signal]');
  if(!picker||!slider||!play||!prev||!next||!count||!log||!path||!baseline||!dot||!signalDot)return;
  const select=picker,input=slider,playButton=play,previous=prev,following=next,counter=count,events=log,chart=path,base=baseline,marker=dot,signalMarker=signalDot;
  const states=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-state]'));
  const nodes=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-node]'));
  const orbits=Array.from(root.querySelectorAll<SVGGElement>('[data-engineering-orbit]'));
  const labels=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-label]'));
  const values=Array.from(root.querySelectorAll<HTMLElement>('[data-engineering-value]'));
  const upper=root.querySelector<SVGTextElement>('[data-engineering-upper]');
  const lower=root.querySelector<SVGTextElement>('[data-engineering-lower]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const life=new AbortController(),{signal}=life;
  let scenario:Scenario='normal',step=0,playing=false,timer:number|undefined,visible=false;
  const put=(node:Element|undefined|null,text:string)=>{if(node&&node.textContent!==text)node.textContent=text;};
  function render(){
    const f=engineeringFrame(slug,scenario,step);
    const full=engineeringFrame(slug,scenario,engineeringSteps).trace;
    const lo=Math.min(...full),hi=Math.max(lo+1,...full);
    const y=(v:number)=>108-(v-lo)/(hi-lo)*90;
    const x=(i:number)=>24+i/engineeringSteps*440;
    states.forEach((node,i)=>put(node,f.nodes[i]));
    nodes.forEach((node,i)=>node.classList.toggle('is-active',i===f.active));
    orbits.forEach((node,i)=>node.classList.toggle('is-active',i===f.active));
    signalMarker.setAttribute('cx',String(68+148*f.active));
    f.metrics.forEach((m,i)=>{put(labels[i],m.label);put(values[i],m.value);});
    chart.setAttribute('d',f.trace.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' '));
    base.setAttribute('d','M24 '+y(full[0]).toFixed(2)+' H464');
    marker.setAttribute('cx',String(x(step)));marker.setAttribute('cy',String(y(f.trace[step])));
    put(upper,hi.toFixed(1));put(lower,lo.toFixed(1));
    chart.ownerSVGElement?.setAttribute('aria-label',f.trend+'：'+f.trace.map(v=>v.toFixed(1)).join('，'));
    const rows=[];
    for(let i=Math.max(0,step-3);i<=step;i++){
      const li=document.createElement('li'),number=document.createElement('span');
      number.textContent=String(i).padStart(2,'0');li.append(number,document.createTextNode(engineeringFrame(slug,scenario,i).event));rows.push(li);
    }
    events.replaceChildren(...rows);
    input.value=String(step);put(counter,step+' / '+engineeringSteps);
    input.setAttribute('aria-valuetext','第 '+step+' 步：'+f.event);
    previous.disabled=step===0;following.disabled=step===engineeringSteps;
    root.dataset.engineeringMode=scenario;root.dataset.engineeringPosition=String(step);
  }
  function pause(){
    if(timer!==undefined)window.clearTimeout(timer);
    timer=undefined;playing=false;put(playButton,'运行');playButton.setAttribute('aria-pressed','false');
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
  select.addEventListener('change',()=>{scenario=select.value as Scenario;seek(0);},{signal});
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(!visible)pause();});
  observer.observe(root);
  function syncMotion(){pause();playButton.disabled=motion.matches;}
  motion.addEventListener('change',syncMotion,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},{signal});
  window.addEventListener('pagehide',event=>{pause();if(!event.persisted){observer.disconnect();life.abort();}},{signal});
  syncMotion();render();root.querySelectorAll<HTMLElement>('[data-engineering-controls]').forEach(c=>c.hidden=false);
}
