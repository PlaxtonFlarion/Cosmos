/** 固定教学界面共享查询、文本写入及可撤销事件绑定。 */
export function engineeringUI(root:ParentNode,signal:AbortSignal,prefix=''){
  const selector=(key:string)=>'[data-'+prefix+key+']';
  return {
    q:<T extends Element=HTMLElement>(key:string)=>root.querySelector<T>(selector(key))!,
    all:<T extends Element=HTMLElement>(key:string)=>Array.from(root.querySelectorAll<T>(selector(key))),
    on:<K extends keyof HTMLElementEventMap>(node:EventTarget,type:K,listener:(event:HTMLElementEventMap[K])=>void)=>node.addEventListener(type,listener as EventListener,{signal}),
  };
}
export function put(node:Element|null|undefined,value:string){
  if(node&&node.textContent!==value)node.textContent=value;
}
