// 浏览器与发布审计共用真实坐标契约。此函数在浏览器页面执行，不依赖外部闭包。
export function measureChapterLayout(el){
  const mode=el.getAttribute('data-chapter-scale');
  if(mode!=='macrocosm'&&mode!=='microcosm')throw Error('未知尺度布局：'+mode);
  const selectors=['.chapter-coordinate','.chapter-coordinate span','.chapter-rail','.chapter-opening-copy>.eyebrow','h1','.chapter-translation','.chapter-manifesto','.chapter-opening-story,.chapter-concepts','.art-signature,.world-jumps','.scale-mark','.scale-copy>.eyebrow','.scale-direction','.scale-note','.scale-portal a.action','.scale-actions',
    ...(mode==='macrocosm'?['.art-coordinate','.art-signature strong','.art-reading','.art-motif']:['.chapter-concepts li:nth-child(1)','.chapter-concepts li:nth-child(2)','.chapter-concepts li:nth-child(3)'])];
  const rect=node=>{
    const {x,y,width,height}=node.getBoundingClientRect();
    return [x+scrollX,y+scrollY,width,height];
  };
  const layout=Object.fromEntries(selectors.map(selector=>{
    const node=el.querySelector(selector);
    if(!node)throw Error('缺少布局区域：'+selector);
    return [selector,rect(node)];
  }));
  layout['序章边界']=rect(el);
  if(!el.nextElementSibling)throw Error('缺少正文起点');
  layout['正文起点']=rect(el.nextElementSibling).slice(0,3);
  return layout;
}
export function layoutDifferences(reference,actual){
  if(JSON.stringify(Object.keys(reference))!==JSON.stringify(Object.keys(actual)))throw Error('布局契约区域不一致');
  for(const [selector,values] of Object.entries(actual)){
    const expected=reference[selector];
    if(values.length!==expected.length||!values.every(Number.isFinite)||!expected.every(Number.isFinite))throw Error('无效布局坐标：'+selector);
  }
  return Object.entries(actual).flatMap(([selector,values])=>values.map((value,i)=>({selector,axis:['x','y','width','height'][i],delta:Math.abs(value-reference[selector][i])}))).filter(entry=>entry.delta>1);
}
