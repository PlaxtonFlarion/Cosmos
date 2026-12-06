// 每个试点领域仅有一条时间轴；连续游标不执行事件。
const q=s=>document.querySelector(s),input=q('#phase-input'),frames=document.querySelectorAll('[data-phase-frame]'),motion=matchMedia('(prefers-reduced-motion: reduce)'),marker=q('#phase-marker');
function draw(){
  const v=input.valueAsNumber,n=Math.floor(v),t=v/Number(input.max);
  marker.setAttribute('cx',24+312*t);
  marker.setAttribute('cy',56+Number(marker.dataset.bend)*t*(1-t));
  frames.forEach((frame,j)=>frame.hidden=j!==n);
  input.setAttribute('aria-valuetext',frames[n].textContent.trim());
}
function sync(){input.step=motion.matches?'1':'.01';draw()}
input.oninput=draw;motion.onchange=sync;sync();input.parentElement.hidden=false;
