import { brandAct } from './brand-world.ts';
import { isBrandKind, type BrandFrame } from './brand-stage.ts';
import { initialInspection,inspectRotate,inspectZoom,inspectDistance } from './brand-inspection.ts';

/** 原生模态展厅只接管共享画布，不创建渲染器或第二个动画循环。 */
export function mountBrandGallery(root:HTMLElement,schedule:()=>void,signal:AbortSignal,motion:MediaQueryList) {
  const candidate=root.querySelector<HTMLDialogElement>('[data-brand-gallery]');
  if(!candidate||typeof candidate.showModal!=='function') return;
  const dialog=candidate;
  const stage=dialog.querySelector<HTMLElement>('[data-gallery-stage]');
  const phaseInput=dialog.querySelector<HTMLInputElement>('[data-gallery-phase]');
  const zoomInput=dialog.querySelector<HTMLInputElement>('[data-gallery-zoom]');
  const percent=dialog.querySelector<HTMLElement>('[data-gallery-percent]');
  const heading=dialog.querySelector<HTMLElement>('[data-gallery-title]');
  if(!stage||!phaseInput||!zoomInput||!percent||!heading)return;
  const host=stage,phase=phaseInput,zoom=zoomInput,phaseLabel=percent,title=heading;
  const panels=Array.from(dialog.querySelectorAll<HTMLElement>('[data-gallery-panel]'));
  const marks=Array.from(host.querySelectorAll<HTMLElement>('[data-gallery-mark]'));
  const selectors=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-gallery-select]'));
  if(!panels.length||panels.length!==marks.length||panels.length!==selectors.length)return;
  let index=0,progress=1,view=initialInspection();
  let trigger:HTMLButtonElement|undefined;
  const pointers=new Map<number,{x:number;y:number}>();
  let lastAct=-1;
  let dirty=true;
  const clearPointers=()=>{
    const ids=[...pointers.keys()];
    pointers.clear();
    for(const id of ids)if(host.hasPointerCapture(id))host.releasePointerCapture(id);
    delete host.dataset.dragging;
  };
  function changed(){dirty=true;schedule();}
  function select(i:number){
    index=(i+panels.length)%panels.length;
    clearPointers();
    progress=1;view=initialInspection();lastAct=-1;
    panels.forEach((panel,n)=>{panel.hidden=n!==index;});
    marks.forEach((mark,n)=>{mark.hidden=n!==index;});
    selectors.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===index)));
    title.textContent=panels[index].dataset.galleryTitle??'宇宙展厅';
    dialog.style.setProperty('--chapter',panels[index].dataset.galleryColor??'#d6e2f8');
    changed();
  }
  function update(){
    if(!dirty)return;
    dirty=false;
    const act=brandAct(progress);
    if(act!==lastAct){
      lastAct=act;
      panels[index].querySelectorAll<HTMLElement>('[data-gallery-cue]').forEach((cue,n)=>{cue.hidden=n!==act;});
    }
    const p=String(Math.round(progress*1000));
    if(phase.value!==p)phase.value=p;
    const z=String(Math.round(view.zoom*100));
    if(zoom.value!==z)zoom.value=z;
    const text=Math.round(progress*100)+'%';
    if(phaseLabel.textContent!==text)phaseLabel.textContent=text;
    host.style.setProperty('--gallery-phase',String(progress));
    // 矢量降级保留有限透视和缩放，完整三维自由旋转由 GPU 模型负责。
    host.style.setProperty('--gallery-yaw',Math.sin(view.yaw).toFixed(3));
    host.style.setProperty('--gallery-pitch',String(view.pitch));
    host.style.setProperty('--gallery-zoom',String(view.zoom));
    host.dataset.galleryYaw=view.yaw.toFixed(3);
    host.dataset.galleryPitch=view.pitch.toFixed(3);
    host.dataset.galleryZoom=view.zoom.toFixed(3);
  }
  for(const button of root.querySelectorAll<HTMLButtonElement>('[data-gallery-open]')){
    button.hidden=false;
    button.addEventListener('click',()=>{
      const i=panels.findIndex(panel=>panel.dataset.galleryPanel===button.dataset.galleryOpen);
      if(i<0||dialog.open)return;
      trigger=button;
      select(i);
      dialog.showModal();
      update();
      schedule();
    },{signal});
  }
  selectors.forEach((button,i)=>button.addEventListener('click',()=>select(i),{signal}));
  dialog.querySelector('[data-gallery-close]')?.addEventListener('click',()=>dialog.close(),{signal});
  dialog.querySelector('[data-gallery-prev]')?.addEventListener('click',()=>select(index-1),{signal});
  dialog.querySelector('[data-gallery-next]')?.addEventListener('click',()=>select(index+1),{signal});
  dialog.querySelector('[data-gallery-reset]')?.addEventListener('click',()=>{view=initialInspection();changed();},{signal});
  dialog.addEventListener('close',()=>{
    clearPointers();
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
    trigger=undefined;
    schedule();
  },{signal});
  phase.addEventListener('input',()=>{progress=phase.valueAsNumber/1000;changed();},{signal});
  zoom.addEventListener('input',()=>{view=inspectZoom(view,zoom.valueAsNumber/100/view.zoom);changed();},{signal});
  function step(key:string){
    const deltas:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const d=deltas[key];
    if(d)view=inspectRotate(view,d[0],d[1],24);
    else if(key==='+'||key==='=')view=inspectZoom(view,1.12);
    else if(key==='-')view=inspectZoom(view,1/1.12);
    else if(key==='Home')view=initialInspection();
    else return false;
    changed();return true;
  }
  host.addEventListener('keydown',event=>{if(step(event.key))event.preventDefault();},{signal});
  for(const button of dialog.querySelectorAll<HTMLButtonElement>('[data-gallery-key]')){
    button.addEventListener('click',()=>step(button.dataset.galleryKey??''),{signal});
  }
  host.addEventListener('pointerdown',event=>{
    if(event.button!==0||pointers.size>=2)return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    try { host.setPointerCapture(event.pointerId); } catch { pointers.delete(event.pointerId); return; }
    host.dataset.dragging='';
  },{signal});
  host.addEventListener('pointermove',event=>{
    const previous=pointers.get(event.pointerId);
    if(!previous)return;
    const next={x:event.clientX,y:event.clientY};
    if(pointers.size===2){
      const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1];
      if(other){
        const before=inspectDistance(previous,other),after=inspectDistance(next,other);
        if(before>2&&after>2)view=inspectZoom(view,after/before);
      }
    }else view=inspectRotate(view,next.x-previous.x,next.y-previous.y,Math.max(1,Math.min(host.clientWidth,host.clientHeight)));
    pointers.set(event.pointerId,next);
    changed();
  },{signal});
  const end=(event:PointerEvent)=>{pointers.delete(event.pointerId);if(!pointers.size)delete host.dataset.dragging;};
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)host.addEventListener(type,end,{signal});
  host.addEventListener('wheel',event=>{
    // 仅展厅的观察区域拦截滚轮；不拦截浏览器 Ctrl/Meta 缩放。
    if(event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?host.clientHeight:1);
    view=inspectZoom(view,Math.exp(-Math.max(-250,Math.min(250,delta))*.002));
    changed();
  },{passive:false,signal});
  const resize=new ResizeObserver(()=>{if(dialog.open)schedule();});
  resize.observe(host);
  motion.addEventListener('change',changed,{signal});
  signal.addEventListener('abort',()=>{resize.disconnect();clearPointers();if(dialog.open)dialog.close();},{once:true});
  return {
    get open(){return dialog.open;},
    frame():BrandFrame|null{
      update();
      if(motion.matches)return null;
      const panel=panels[index],kind=panel.dataset.galleryKind;
      if(!isBrandKind(kind))return null;
      const rect=host.getBoundingClientRect();
      if(!rect.width||!rect.height)return null;
      return {host,kind,color:panel.dataset.galleryColor??'#d6e2f8',width:rect.width,height:rect.height,
        progress,x:0,y:0,inspection:view};
    },
    suspend(){clearPointers();},
  };
}
