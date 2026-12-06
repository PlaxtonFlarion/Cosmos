/** 页面级生命周期：挂起先撤销活动资格，非 BFCache 离开再终止所有订阅。 */
export function createPageLifetime(suspend:()=>void,resume:()=>void){
  const controller=new AbortController(),{signal}=controller;
  let suspended=false;
  const active=()=>!suspended&&!document.hidden&&!signal.aborted;
  const reconcile=()=>{if(active())resume();else suspend();};
  document.addEventListener('visibilitychange',reconcile,{signal});
  window.addEventListener('pagehide',event=>{
    suspended=true;suspend();
    if(!event.persisted)controller.abort();
  },{signal});
  window.addEventListener('pageshow',event=>{
    if(event.persisted){suspended=false;reconcile();}
  },{signal});
  return {signal,active};
}
