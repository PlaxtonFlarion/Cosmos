// 历史帧与观察选择分离；证据与关联索引由构建端生成。
const get=id=>document.getElementById(id),input=get('phase-input'),marker=get('phase-marker'),root=input.closest('[data-knowledge-phase]'),q=s=>root.querySelector('[data-'+s+']'),all=s=>Array.from(root.querySelectorAll('[data-'+s+']'));
const frames=all('phase-frame'),buttons=all('spatial-node'),links=all('spatial-seek'),nav=q('spatial-navigation'),feedback=q('spatial-feedback'),summary=q('spatial-summary'),initial=feedback.textContent,motion=matchMedia('(prefers-reduced-motion: reduce)');
const evidence=frames.map(f=>JSON.parse(f.dataset.spatialEvidence)),indices=buttons.map(b=>JSON.parse(b.dataset.evidenceIndices));
let selected=-1,last=-1,lastNode=-2;
function draw(){
  const n=Math.floor(+input.value),t=input.value/input.max;
  marker.setAttribute('cx',24+312*t);
  marker.setAttribute('cy',56+marker.dataset.bend*t*(1-t));
  if(n===last&&selected===lastNode)return;
  frames.forEach((f,j)=>f.hidden=j!==n);
  input.setAttribute('aria-valuetext',frames[n].dataset.phaseLabel);
  const record=evidence[n][selected],related=indices[selected];
  feedback.textContent=record?.[0]??initial;
  nav.hidden=!record;summary.textContent=record?.[1]??'';
  links.forEach((link,j)=>{link.hidden=!related?.includes(j);if(!link.hidden&&j===n)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current')});
  last=n;lastNode=selected;
}
function select(n){
  if(selected>=0){
    const b=buttons[selected];b.setAttribute('aria-pressed','false');b.style.borderStyle='dashed';
    if(n<0&&q('spatial-panel').contains(document.activeElement))b.focus();
  }
  selected=n;
  if(n>=0){const b=buttons[n];b.setAttribute('aria-pressed','true');b.style.borderStyle='solid'}
  draw();
}
root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.name==='observe')select(selected===+b.value?-1:+b.value);
  if(b.name==='clear')select(-1);
  if(b.name==='seek'&&!b.hidden){input.value=b.value;draw()}
};
root.onkeydown=e=>{if(e.key==='Escape')select(-1)};
input.oninput=draw;motion.onchange=()=>{input.step=motion.matches?1:.01;if(motion.matches)input.value=Math.floor(+input.value);draw()};
motion.onchange();q('phase-controls').hidden=q('spatial-controls').hidden=q('spatial-panel').hidden=false;
