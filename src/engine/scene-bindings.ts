/** 固定 SVG 节点契约：一次查询，完整校验，缺失时保留静态画面。 */
export function sceneSlots(root:ParentNode,field:string,spec:readonly (readonly [string,number])[]){
  const svg=root.querySelector('[data-'+field+']');
  if(!svg)return;
  return collectSlots(svg,spec);
}
function collectSlots(svg:Element,spec:readonly (readonly [string,number])[]){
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
  return parseTrack<T>(root.querySelector('[data-'+field+']'),count,valid);
}
function parseTrack<T>(svg:Element|null,count:number,valid:(frame:T)=>boolean){
  const raw=svg?.getAttribute('data-scene-keyframes');
  if(!raw)return;
  try{
    const track=JSON.parse(raw) as {stages:string[];frames:T[]};
    if(track.stages?.length===count&&track.frames?.length===count&&track.stages.every(s=>typeof s==='string')&&track.frames.every(valid))return track;
  }catch{/* 静态回退 */}
}

/** 场景挂载仅查找一次 SVG；两种契约都通过后才交付绘制权。 */
export function bindSceneTrack<T>(root:ParentNode,field:string,spec:readonly (readonly [string,number])[],count:number,valid:(frame:T)=>boolean){
  const svg=root.querySelector('[data-'+field+']');
  if(!svg)return;
  const slots=collectSlots(svg,spec),track=parseTrack(svg,count,valid);
  if(slots&&track)return {slots,track};
}

/** 同一位置写入一对坐标，保留三位小数与未变化属性保护。 */
export function setScenePoint(node:Element,point:{x:number;y:number},x='cx',y='cy'){
  setSceneAttribute(node,x,point.x);
  setSceneAttribute(node,y,point.y);
}
