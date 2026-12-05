import { motionPose } from './chapter-motion-model.ts';

/** 每页最多六个标识；只在输入帧读取布局，先读后写，不触碰链接或文字。 */
export function mountChapterMotion(){
  const items=Array.from(document.querySelectorAll<HTMLElement>('[data-motion-art]'));
  if(!items.length)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const life=new AbortController(),{signal}=life;
  let pending=0,suspended=false;
  let pointer:{node:HTMLElement;x:number;y:number}|undefined;
  function cancel(){if(pending)cancelAnimationFrame(pending);pending=0;}
  function schedule(){if(!pending&&!suspended&&!document.hidden&&!motion.matches)pending=requestAnimationFrame(frame);}
  function frame(){
    pending=0;
    const height=innerHeight;
    const poses=items.map(node=>{
      const rect=node.getBoundingClientRect();
      if(!rect.width||!rect.height||rect.bottom<0||rect.top>height)return;
      const active=pointer?.node===node?pointer:undefined;
      return motionPose(rect.top,rect.height,height,active?(active.x-rect.left)/rect.width*2-1:0,active?(active.y-rect.top)/rect.height*2-1:0);
    });
    items.forEach((node,i)=>{
      const pose=poses[i];
      if(!pose){delete node.dataset.motionReady;return;}
      if(node.dataset.motionReady===undefined)node.dataset.motionReady='';
      for(const [key,value] of Object.entries(pose)){
        const property='--motion-'+key,next=value.toFixed(3);
        if(node.style.getPropertyValue(property)!==next)node.style.setProperty(property,next);
      }
    });
  }
  function reset(){cancel();pointer=undefined;items.forEach(node=>delete node.dataset.motionReady);}
  for(const node of items){
    node.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse'||motion.matches)return;
      pointer={node,x:event.clientX,y:event.clientY};schedule();
    },{passive:true,signal});
    node.addEventListener('pointerleave',()=>{if(pointer?.node===node){pointer=undefined;schedule();}},{signal});
  }
  const resize=new ResizeObserver(schedule);
  items.forEach(node=>resize.observe(node));
  window.addEventListener('scroll',schedule,{passive:true,signal});
  window.addEventListener('resize',schedule,{passive:true,signal});
  motion.addEventListener('change',()=>{reset();schedule();},{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else schedule();},{signal});
  window.addEventListener('pagehide',event=>{suspended=true;reset();if(!event.persisted){resize.disconnect();life.abort();}},{signal});
  window.addEventListener('pageshow',event=>{if(event.persisted){suspended=false;schedule();}},{signal});
  schedule();
}
