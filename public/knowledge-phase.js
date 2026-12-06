const get=id=>document.getElementById(id),input=get('phase-input'),marker=get('phase-marker'),root=input.closest('[data-knowledge-phase]'),frames=root.querySelectorAll('[data-phase-frame]'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const spatial=root.querySelector('[data-spatial-controls]'),panel=root.querySelector('[data-spatial-panel]'),feedback=root.querySelector('[data-spatial-feedback]'),buttons=spatial.querySelectorAll('[data-spatial-node]');
const navigation=panel.querySelector('[data-spatial-navigation]'),summary=panel.querySelector('[data-spatial-summary]'),links=navigation.querySelectorAll('[data-spatial-seek]');
const indices=new Map(Array.from(buttons,b=>[b.dataset.spatialNode,new Set(JSON.parse(b.dataset.evidenceIndices))]));
const evidence=Array.from(frames,f=>JSON.parse(f.dataset.spatialEvidence));
let selected='';
function observe(n){
  const node=evidence[n].find(item=>item.id===selected);
  const text=node?node.label+' · '+node.evidence:'选择图面节点，观察当前历史帧的证据。';
  if(feedback.textContent!==text)feedback.textContent=text;
  const related=indices.get(selected);
  navigation.hidden=!related;
  if(related){
    const message=`关联历史事件 ${related.size} / ${frames.length} · ${related.has(n)?'当前事件相关':'当前事件不在关联索引中'}`;
    if(summary.textContent!==message)summary.textContent=message;
  }
  links.forEach(link=>{
    const i=+link.dataset.spatialSeek;
    link.hidden=!related?.has(i);
    if(related?.has(i)&&i===n)link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  });
  buttons.forEach(button=>{
    const active=button.dataset.spatialNode===selected;
    button.setAttribute('aria-pressed',String(active));
    button.style.borderColor=active?'#e5efff':'#819abb';
    button.style.borderStyle=active?'solid':'dashed';
    button.style.boxShadow=active?'0 0 0 2px #bdd5f5':'none';
  });
}
function draw(){
  const v=+input.value,n=Math.floor(v),t=v/input.max;
  marker.setAttribute('cx',24+312*t);
  marker.setAttribute('cy',56+marker.dataset.bend*t*(1-t));
  frames.forEach((f,j)=>f.hidden=j!==n);
  input.setAttribute('aria-valuetext',frames[n].dataset.phaseLabel);
  observe(n);
}
function sync(){
  if(motion.matches)input.value=Math.floor(+input.value);
  input.step=motion.matches?1:.01;draw()
}
function select(id){
  if(!id&&navigation.contains(document.activeElement))Array.from(buttons).find(b=>b.dataset.spatialNode===selected)?.focus();
  selected=id;observe(Math.floor(+input.value));
}
function seek(i){input.value=String(i);draw();}
navigation.onclick=e=>{
  const link=e.target.closest('[data-spatial-seek]');
  if(link&&indices.get(selected)?.has(+link.dataset.spatialSeek))seek(+link.dataset.spatialSeek);
};
spatial.onclick=e=>{const button=e.target.closest('[data-spatial-node]');if(button)select(button.dataset.spatialNode===selected?'':button.dataset.spatialNode);};
panel.querySelector('[data-spatial-clear]').onclick=()=>select('');
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected)select('');});
input.oninput=draw;motion.onchange=sync;sync();const controls=input.parentElement;controls.onclick=e=>{if(e.target.tagName==='BUTTON')seek(+e.target.value)};controls.hidden=false;spatial.hidden=false;panel.hidden=false;
