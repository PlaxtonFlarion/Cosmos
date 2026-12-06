const q=id=>document.getElementById(id),input=q('phase-input'),marker=q('phase-marker'),frames=document.querySelectorAll('[data-phase-frame]'),motion=matchMedia('(prefers-reduced-motion: reduce)'),buttons=[q('phase-back'),q('phase-play')];
let pending=0,direction=0,last=0,value=+input.value,index=-1;
function draw(){
  input.value=Math.floor(value*100)/100;
  const n=Math.floor(+input.value),t=input.value/input.max;
  marker.setAttribute('cx',24+312*t);marker.setAttribute('cy',56+marker.dataset.bend*t*(1-t));
  if(n!==index){frames.forEach((f,j)=>f.hidden=j!==n);input.setAttribute('aria-valuetext',frames[n].textContent.trim());index=n}
}
function stop(){
  cancelAnimationFrame(pending);direction=0;last=0;
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
}
function tick(now){
  if(!direction||document.hidden||motion.matches){stop();return}
  value=Math.max(0,Math.min(+input.max,value+direction*(last?Math.min(50,now-last)/900:0)));
  last=now;draw();
  if(value===0&&direction<0||value===+input.max&&direction>0)stop();else pending=requestAnimationFrame(tick)
}
buttons.forEach((b,i)=>b.onclick=()=>{
  const d=i?1:-1,old=direction;stop();
  if(old===d||motion.matches||document.hidden)return;
  if(value===(i?+input.max:0))value=i?0:+input.max;
  direction=d;b.setAttribute('aria-pressed','true');draw();pending=requestAnimationFrame(tick)
});
input.oninput=()=>{stop();value=+input.value;draw()};
input.onpointerdown=stop;
function sync(){
  stop();if(motion.matches)value=Math.floor(value);
  buttons.forEach(b=>b.disabled=motion.matches);
  input.step=motion.matches?1:.01;draw()
}
motion.onchange=sync;document.addEventListener('visibilitychange',stop);addEventListener('pagehide',stop);
new IntersectionObserver(([e])=>{if(!e.isIntersecting)stop()}).observe(input.parentElement.parentElement);
sync();input.parentElement.hidden=false;
