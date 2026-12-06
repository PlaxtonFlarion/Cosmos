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
