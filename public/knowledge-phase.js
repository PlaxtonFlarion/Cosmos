const $=id=>document.getElementById(id),root=$('phase-root'),i=$('phase-input'),m=$('phase-marker'),f=$('phase-frames').children,p=$('spatial-panel'),s=$('spatial-nodes'),v=$('spatial-feedback'),a=$('spatial-summary'),g=$('spatial-navigation'),r=matchMedia('(prefers-reduced-motion: reduce)');
const camera=JSON.parse($('phase-frames').dataset.camera),data=Array.from(f,e=>JSON.parse(e.dataset.spatialEvidence)),links=g.querySelectorAll('button');let b,last;
function draw(){
  const n=Math.floor(i.value),t=i.value/i.max;m.setAttribute('cx',24+312*t);m.setAttribute('cy',56+m.dataset.bend*t*(1-t));
  // 同一摄影坐标同时作用于图面与观察热区；视觉相位不切换事实。
  const u=i.value-n,w=u*u*(3-2*u);
  camera[n].forEach((x,j)=>root.style.setProperty('--camera-'+['x','y','scale'][j],(x+(camera[Math.min(n+1,f.length-1)][j]-x)*w)+(j<2?'%':'')));
  const d=data[n][b?.value||0];if(last===d)return;last=d;
  for(const e of f)e.hidden=e!==f[n];i.setAttribute('aria-valuetext',f[n].dataset.phaseLabel);
  if(v.textContent!==d[0])v.textContent=d[0];a.textContent=d[1];g.hidden=!b;
  links.forEach((e,j)=>{e.hidden=!d[2].includes(j);if(!e.hidden&&j===n)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current')});
}
function select(e){if(b){b.setAttribute('aria-pressed','false');b.style.borderStyle='dashed';if(!e&&p.contains(document.activeElement))b.focus()}b=e;if(b){b.setAttribute('aria-pressed','true');b.style.borderStyle='solid'}draw()}
root.onclick=({target:e})=>{if(e.name==='seek'){i.value=e.value;draw()}else if(e.name==='observe')select(e===b||!e.value?null:e)};
root.onkeydown=e=>{if(e.key==='Escape')select()};i.oninput=draw;r.onchange=()=>{i.step=r.matches?1:.01;if(r.matches)i.value=Math.floor(i.value);draw()};r.onchange();i.parentElement.hidden=s.hidden=p.hidden=false;
