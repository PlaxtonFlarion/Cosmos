/** 固定 SVG 节点契约：一次查询，完整校验，缺失时保留静态画面。 */
export function sceneSlots(root:ParentNode,field:string,spec:readonly (readonly [string,number])[]){
  const svg=root.querySelector('[data-'+field+']');
  if(!svg)return;
  const groups=spec.map(([selector,count])=>Array.from(svg.querySelectorAll(selector)).slice(0,count+1));
  if(groups.some((group,i)=>group.length!==spec[i][1]))return;
  return groups;
}
export function setSceneAttribute(node:Element,attribute:string,value:string|number){
  const next=typeof value==='number'?value.toFixed(3):value;
  if(node.getAttribute(attribute)!==next)node.setAttribute(attribute,next);
}

/** 构建端生成的数据只在实际时间轴挂载时读取。缺失或结构异常保留静态场景。 */
export function readSceneKeyframes<T>(root:ParentNode,field:string,count:number,valid:(frame:T)=>boolean){
  const raw=root.querySelector('[data-'+field+']')?.getAttribute('data-scene-keyframes');
  if(!raw)return;
  try{
    const track=JSON.parse(raw) as {stages:string[];frames:T[]};
    if(track.stages?.length===count&&track.frames?.length===count&&track.stages.every(s=>typeof s==='string')&&track.frames.every(valid))return track;
  }catch{/* 静态回退 */}
}
