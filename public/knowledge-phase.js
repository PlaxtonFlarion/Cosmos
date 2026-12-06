// 视觉位置连续，事实只在已完成的整数边界切换。没有播放时钟或常驻动画。
for(const root of document.querySelectorAll('[data-knowledge-phase]')){
  const range=root.querySelector('input'),marker=root.querySelector('[data-phase-marker]'),
    line=root.querySelector('[data-phase-line]'),frames=[...root.querySelectorAll('[data-phase-frame]')];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let previous=-1;
  function render(){
    const value=range.valueAsNumber,index=Math.floor(value),x=24+312*value/Number(range.max);
    marker.setAttribute('cx',x);line.setAttribute('x2',x);
    if(index!==previous){
      if(previous>=0)frames[previous].hidden=true;
      frames[index].hidden=false;
      range.setAttribute('aria-valuetext',frames[index].textContent.trim());
      previous=index;
    }
  }
  function sync(){
    range.step=motion.matches?'1':'.01';
    if(motion.matches)range.value=String(Math.round(range.valueAsNumber));
    render();
  }
  range.addEventListener('input',render);
  motion.addEventListener('change',sync);
  sync();root.querySelector('[data-phase-controls]').hidden=false;
}

// 旧基础实验同样只消费构建端的模型结果，不在浏览器重复携带模型。
const lab=document.querySelector('[data-micro-lab]');
if(lab){
  const input=lab.querySelector('input'),value=lab.querySelector('[data-lab-value]'),
    result=lab.querySelector('[data-lab-result]'),results=JSON.parse(lab.dataset.labResults);
  function render(){
    value.textContent=input.value;
    result.textContent=results[input.valueAsNumber-Number(input.min)];
  }
  input.addEventListener('input',render);
  render();lab.querySelector('[data-lab-control]').hidden=false;
}
