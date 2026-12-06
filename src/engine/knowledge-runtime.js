import {createNarrativePlayback} from './narrative-playback.ts';
import {createPageLifetime} from './page-lifetime.ts';
import {directorDuration,directorPosition,directorElapsed} from './knowledge-director-clock.ts';

/** 用户主动播放才申请帧；历史、摄影与光学继续使用同一 draw 入口。 */
export function mountKnowledgeRuntime(){
const $=id=>document.getElementById(id),root=$('phase-root'),i=$('phase-input'),m=$('phase-marker'),f=$('phase-frames').children,p=$('spatial-panel'),s=$('spatial-nodes'),v=$('spatial-feedback'),a=$('spatial-summary'),g=$('spatial-navigation'),r=matchMedia('(prefers-reduced-motion: reduce)');
const camera=JSON.parse($('phase-frames').dataset.camera),data=Array.from(f,e=>JSON.parse(e.dataset.spatialEvidence)),links=g.querySelectorAll('button');let b,last;
function draw(){
  const n=Math.floor(i.value),t=i.value/i.max;m.setAttribute('cx',24+312*t);m.setAttribute('cy',56+m.dataset.bend*t*(1-t));
  const u=i.value-n,w=u*u*(3-2*u),[x,y,k,l]=camera[n].map((v,j)=>v+((camera[n+1]||camera[n])[j]-v)*w);
  root.style.cssText=`--camera-x:${x}%;--camera-y:${y}%;--camera-scale:${k};--camera-light:${l}`;
  const d=data[n][b?.value||0];if(last===d)return;last=d;
  for(const e of f)e.hidden=e!==f[n];i.setAttribute('aria-valuetext',f[n].dataset.phaseLabel);
  if(v.textContent!==d[0])v.textContent=d[0];a.textContent=d[1];g.hidden=!b;
  links.forEach((e,j)=>{e.hidden=!d[2].includes(j);if(!e.hidden&&j===n)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current')});
}
function select(e){if(b){b.setAttribute('aria-pressed','false');b.style.borderStyle='dashed';if(!e&&p.contains(document.activeElement))b.focus()}b=e;if(b){b.setAttribute('aria-pressed','true');b.style.borderStyle='solid'}draw()}
const play=$('phase-play'),track=JSON.parse($('phase-frames').dataset.director),duration=directorDuration(track);
let visible=false;
const player=createNarrativePlayback({
  request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id),
  render:progress=>{
    const {phase,index}=directorPosition(track,progress*duration);
    // 原生滑块按百分之一量化，不得四舍五入越过下一历史边界。
    const value=String(Math.min(index+.99,Math.round(phase*100)/100));
    if(i.value!==value){i.value=value;draw()}
  },
  onPlaying:playing=>{play.textContent=playing?'暂停':'播放'},
},duration);
const life=createPageLifetime(reconcile,reconcile),{signal}=life;
function reconcile(){play.disabled=!visible||!life.active()||r.matches;if(play.disabled)player.pause()}
const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);reconcile()});
function seek(value){
  i.value=String(value);
  player.seek(+i.value===+i.max?1:directorElapsed(track,+i.value)/duration,false);
  draw();
}
play.onclick=()=>{if(player.isPlaying())player.pause();else if(!play.disabled)player.play()};
root.onclick=({target:e})=>{
  if(e.name==='seek'&&!e.hidden)seek(e.value);
  else if(e.name==='observe'){player.pause();select(e===b||!e.value?null:e)}
};
root.onkeydown=e=>{if(e.key==='Escape'){player.pause();select()}};
i.oninput=()=>seek(i.value);
function motion(){
  if(r.matches)i.value=Math.floor(i.value);
  i.step=r.matches?1:.01;seek(i.value);reconcile();
}
r.addEventListener('change',motion,{signal});
signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
motion();i.parentElement.hidden=s.hidden=p.hidden=false;observer.observe(root);
}
