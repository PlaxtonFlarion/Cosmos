import {mountNarrativePlayer} from './narrative-player.ts';
import {directorDuration,directorPhase,directorElapsed} from './knowledge-director-clock.ts';

/** 用户主动播放才申请帧；历史、摄影与光学继续使用同一 draw 入口。 */
export function mountKnowledgeRuntime(){
const $=id=>document.getElementById(id),root=$('phase-root'),i=$('phase-input'),m=$('phase-marker'),host=$('phase-frames'),f=host.children,p=$('spatial-panel'),s=$('spatial-nodes'),v=$('spatial-feedback'),a=$('spatial-summary'),g=$('spatial-navigation'),r=matchMedia('(prefers-reduced-motion: reduce)');
const camera=JSON.parse(host.dataset.camera),data=Array.from(f,e=>JSON.parse(e.dataset.spatialEvidence)),links=g.querySelectorAll('[data-spatial-seek]');let b,last,frame=f[0];
function draw(){
  const n=Math.floor(i.value),t=i.value/i.max;m.setAttribute('cx',24+312*t);m.setAttribute('cy',56+m.dataset.bend*t*(1-t));
  const u=i.value-n,w=u*u*(3-2*u),[x,y,k,l]=camera[n].map((v,j)=>v+((camera[n+1]||camera[n])[j]-v)*w);
  root.style.cssText=`--camera-x:${x}%;--camera-y:${y}%;--camera-scale:${k};--camera-light:${l}`;
  const d=data[n][b?.value||0];if(last===d)return;last=d;
  if(frame!==f[n]){frame.hidden=true;frame=f[n];frame.hidden=false}
  i.setAttribute('aria-valuetext',frame.dataset.phaseLabel);
  if(v.textContent!==d[0])v.textContent=d[0];a.textContent=d[1];g.hidden=!b;
  links.forEach((e,j)=>{e.hidden=!d[2].includes(j);if(!e.hidden&&j===n)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current')});
}
// 视觉选中态由 aria-pressed 派生，不再维护第二份边框状态。
function select(e){if(b){b.setAttribute('aria-pressed','false');if(!e&&p.contains(document.activeElement))b.focus()}b=e;b?.setAttribute('aria-pressed','true');draw()}
const play=$('phase-play'),track=JSON.parse(host.dataset.director),duration=directorDuration(track);
const {player,signal}=mountNarrativePlayer(root,play,r,progress=>{
  const phase=directorPhase(track,progress*duration);
  // 原生滑块按百分之一量化，不得四舍五入越过下一历史边界。
  const value=String(Math.min(Math.floor(phase)+.99,Math.round(phase*100)/100));
  if(i.value!==value){i.value=value;draw()}
},duration);
function seek(value){
  i.value=String(value);
  player.seek(+i.value===+i.max?1:directorElapsed(track,+i.value)/duration,false);
  draw();
}
root.addEventListener('click',({target:e})=>{
  if(e.name==='seek'&&!e.hidden)seek(e.value);
  else if(e.name==='observe'){player.pause();select(e===b||!e.value?null:e)}
},{signal});
root.addEventListener('keydown',e=>{if(e.key==='Escape'){player.pause();select()}},{signal});
i.addEventListener('input',()=>seek(i.value),{signal});
i.addEventListener('pointerdown',()=>player.pause(),{signal});
function motion(){
  if(r.matches)i.value=Math.floor(i.value);
  i.step=r.matches?1:.01;seek(i.value);
}
r.addEventListener('change',motion,{signal});
motion();i.parentElement.hidden=s.hidden=p.hidden=false;
}
