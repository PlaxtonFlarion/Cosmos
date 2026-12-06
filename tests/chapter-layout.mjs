// 浏览器与发布审计共用真实坐标契约。此函数在浏览器页面执行，不依赖外部闭包。
export function measureChapterLayout(el){
  const selectors=['.chapter-coordinate','.chapter-coordinate span','.chapter-rail','.chapter-opening-copy>.eyebrow','h1','.chapter-translation','.chapter-manifesto','.chapter-opening-story,.chapter-concepts','.art-signature,.world-jumps','.scale-mark','.scale-copy>.eyebrow','.scale-direction','.scale-note','.scale-portal a.action','.scale-actions','.art-coordinate','.art-signature strong','.art-reading','.art-motif','.chapter-concepts li:nth-child(1)','.chapter-concepts li:nth-child(2)','.chapter-concepts li:nth-child(3)'];
  const rect=node=>{
    const {x,y,width,height}=node.getBoundingClientRect();
    return [x+scrollX,y+scrollY,width,height];
  };
  const layout=Object.fromEntries(selectors.flatMap(selector=>{
    const node=el.querySelector(selector);
    return node?[[selector,rect(node)]]:[];
  }));
  layout['序章边界']=rect(el);
  if(el.nextElementSibling)layout['正文起点']=rect(el.nextElementSibling).slice(0,3);
  return layout;
}
export function layoutDifferences(reference,actual){
  if(JSON.stringify(Object.keys(reference))!==JSON.stringify(Object.keys(actual)))throw Error('布局契约区域不一致');
  return Object.entries(actual).flatMap(([selector,values])=>values.map((value,i)=>({selector,axis:['x','y','width','height'][i],delta:Math.abs(value-reference[selector][i])}))).filter(entry=>entry.delta>1);
}
