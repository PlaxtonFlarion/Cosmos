const input=document.getElementById('phase-input'),marker=document.getElementById('phase-marker'),frames=document.querySelectorAll('[data-phase-frame]'),motion=matchMedia('(prefers-reduced-motion: reduce)');
function draw(){
  const v=+input.value,n=Math.floor(v),t=v/input.max;
  marker.setAttribute('cx',24+312*t);
  marker.setAttribute('cy',56+marker.dataset.bend*t*(1-t));
  frames.forEach((f,j)=>f.hidden=j!==n);
  input.setAttribute('aria-valuetext',frames[n].textContent.trim());
}
function sync(){
  if(motion.matches)input.value=Math.floor(+input.value);
  input.step=motion.matches?1:.01;draw()
}
input.oninput=draw;motion.onchange=sync;sync();input.parentElement.hidden=false;
