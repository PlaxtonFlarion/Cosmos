import {gestureVelocity,motionGlide,motionFrame,pointerDistance,type MotionGlide} from './gesture-motion.ts';

type Point={x:number;y:number};
type Options<V>={
  get:()=>V;set:(view:V)=>void;rotate:(view:V,dx:number,dy:number,size:number)=>V;
  zoom?:(view:V,factor:number)=>V;takeover?:()=>void;
};
/** DOM 捕获只有一个所有者；连续位移直接写入，惯性只由宿主原帧队列推进。 */
export function mountObservationGesture<V>(host:HTMLElement,signal:AbortSignal,motion:MediaQueryList,options:Options<V>){
  const pointers=new Map<number,Point>(),velocity=gestureVelocity();
  let size=1,glide:{view:V;motion:MotionGlide}|null=null;
  function stopGlide(){glide=null;velocity.clear();delete host.dataset.gliding;}
  function cancel(){
    stopGlide();
    const ids=[...pointers.keys()];pointers.clear();
    for(const id of ids)if(host.hasPointerCapture(id))host.releasePointerCapture(id);
    delete host.dataset.dragging;
  }
  host.addEventListener('pointerdown',event=>{
    if(event.button!==0||pointers.size>=(options.zoom?2:1)||(!event.isPrimary&&!pointers.size)||
      (event.target instanceof Element&&event.target.closest('button,a,input')))return;
    if(pointers.size&&event.pointerType==='mouse')return;
    try{host.setPointerCapture(event.pointerId);}catch{return;}
    stopGlide();options.takeover?.();
    if(!pointers.size)size=Math.max(1,Math.min(host.clientWidth,host.clientHeight));
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===1)velocity.push(event.clientX,event.clientY,event.timeStamp);
    host.dataset.dragging='';
  },{signal});
  function move(event:PointerEvent){
    const previous=pointers.get(event.pointerId);if(!previous)return;
    const next={x:event.clientX,y:event.clientY},view=options.get();
    if(pointers.size===2&&options.zoom){
      const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1];
      if(other){
        const before=pointerDistance(previous,other),after=pointerDistance(next,other);
        if(before>2&&after>2)options.set(options.zoom(view,after/before));
      }
      velocity.clear();
    }else{
      options.set(options.rotate(view,next.x-previous.x,next.y-previous.y,size));
      // 合并事件用于速度估算，不对真实位移重复积分。
      for(const sample of event.getCoalescedEvents?.()??[])velocity.push(sample.clientX,sample.clientY,sample.timeStamp);
      velocity.push(next.x,next.y,event.timeStamp);
    }
    pointers.set(event.pointerId,next);
  }
  host.addEventListener('pointermove',move,{signal});
  function end(event:PointerEvent){
    const old=pointers.get(event.pointerId);if(!old)return;
    if(event.type!=='pointerup'){cancel();return;}
    {
      if(old.x!==event.clientX||old.y!==event.clientY)move(event);
      if(pointers.size===1&&event.pointerType!=='mouse'&&!motion.matches){
        const sample=velocity.release(event.timeStamp);
        const release=sample&&motionGlide(sample.dx,sample.dy,sample.dt,sample.age,size,performance.now());
        if(release){glide={view:options.get(),motion:release};host.dataset.gliding='';options.set(options.get());}
      }
    }
    pointers.delete(event.pointerId);velocity.clear();
    // 双指回到单指时重新采样，避免把捏合速度当成旋转速度。
    for(const point of pointers.values())velocity.push(point.x,point.y,event.timeStamp);
    if(!pointers.size)delete host.dataset.dragging;
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)host.addEventListener(type,end,{signal});
  motion.addEventListener('change',cancel,{signal});
  signal.addEventListener('abort',cancel,{once:true});
  return {
    cancel,
    get active(){return pointers.size>0||glide!==null;},
    frame(now:number){
      if(!glide)return false;
      const next=motionFrame(glide.motion,now);
      options.set(options.rotate(glide.view,next.dx,next.dy,glide.motion.size));
      if(!next.active)stopGlide();
      return next.active;
    },
  };
}
