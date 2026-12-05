import { mountSpatialAtlas } from './spatial-atlas.ts';
import { brandAct,phaseToken,readPhase } from './brand-timeline.ts';
import {syncScaleLinks} from './scale-journey.ts';
import { isBrandKind, type BrandFrame } from './brand-stage.ts';
import { initialInspection,inspectRotate,inspectZoom,inspectDistance,inspectionGlide,glideFrame,type InspectionGlide } from './brand-inspection.ts';

/** 原生模态展厅只接管共享画布，不创建渲染器或第二个动画循环。 */
export function mountBrandGallery(root:HTMLElement,schedule:()=>void,signal:AbortSignal,motion:MediaQueryList) {
  const candidate=root.querySelector<HTMLDialogElement>('[data-brand-gallery]');
  if(!candidate||typeof candidate.showModal!=='function') return;
  const dialog=candidate;
  const stage=dialog.querySelector<HTMLElement>('[data-gallery-stage]');
  const phaseInput=dialog.querySelector<HTMLInputElement>('[data-gallery-phase]');
  const zoomInput=dialog.querySelector<HTMLInputElement>('input[data-gallery-zoom]');
  const percent=dialog.querySelector<HTMLElement>('[data-gallery-percent]');
  const heading=dialog.querySelector<HTMLElement>('[data-gallery-title]');
  if(!stage||!phaseInput||!zoomInput||!percent||!heading)return;
  const host=stage,phase=phaseInput,zoom=zoomInput,phaseLabel=percent,title=heading;
  const panels=Array.from(dialog.querySelectorAll<HTMLElement>('[data-gallery-panel]'));
  const marks=Array.from(host.querySelectorAll<HTMLElement>('[data-gallery-mark]'));
  const selectors=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-gallery-select]'));
  if(!panels.length||panels.length!==marks.length||panels.length!==selectors.length)return;
  const map=dialog.querySelector<HTMLElement>('[data-gallery-map]');
  const body=dialog.querySelector<HTMLElement>('[data-gallery-body]');
  const toggle=dialog.querySelector<HTMLButtonElement>('[data-gallery-map-toggle]');
  let index=0,progress=1,view=initialInspection();
  let mapOpen=false;
  // 同一 SVG 节点在首页和模态展厅之间借用，禁止复制渐变 ID。
  let borrowed:{node:SVGElement;parent:HTMLElement}|undefined;
  let deepLinked=false;
  let trigger:HTMLButtonElement|undefined;
  const pointers=new Map<number,{x:number;y:number}>();
  let glide:InspectionGlide|null=null;
  let sample:{dx:number;dy:number;dt:number;at:number}|null=null;
  let pointerTime=0,gestureSize=1;
  function stopGlide(){glide=null;sample=null;delete host.dataset.gliding;}
  let lastAct=-1;
  let dirty=true;
  const clearPointers=()=>{
    stopGlide();
    const ids=[...pointers.keys()];
    pointers.clear();
    for(const id of ids)if(host.hasPointerCapture(id))host.releasePointerCapture(id);
    delete host.dataset.dragging;
  };
  function changed(){dirty=true;schedule();}
  function returnSymbol(){
    if(borrowed){borrowed.parent.append(borrowed.node);borrowed=undefined;}
  }
  function select(i:number){
    returnSymbol();
    index=(i+panels.length)%panels.length;
    clearPointers();
    progress=1;view=initialInspection();lastAct=-1;
    panels.forEach((panel,n)=>{panel.hidden=n!==index;});
    marks.forEach((mark,n)=>{mark.hidden=n!==index;});
    const slug=panels[index].dataset.galleryPanel;
    const original=Array.from(root.querySelectorAll<HTMLElement>('[data-voyage-chapter]')).find(chapter=>chapter.dataset.voyageChapter===slug)?.querySelector<HTMLElement>('[data-brand-view]');
    const symbol=original?.querySelector<SVGElement>(':scope > .brand-symbol');
    if(original&&symbol){borrowed={node:symbol,parent:original};marks[index].append(symbol);}
    selectors.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===index)));
    title.textContent=panels[index].dataset.galleryTitle??'宇宙展厅';
    dialog.style.setProperty('--chapter',panels[index].dataset.galleryColor??'#d6e2f8');
    changed();
  }
  const mapRoot=map?.querySelector<HTMLElement>('[data-spatial-atlas]');
  const spatial=mapRoot?mountSpatialAtlas(mapRoot,schedule,signal,motion,i=>{select(i);setMap(false);host.focus({preventScroll:true});}):undefined;
  function setMap(open:boolean){
    if(!spatial||!map||!body||!toggle)return;
    mapOpen=open;
    clearPointers();
    map.hidden=!open;body.hidden=open;
    toggle.setAttribute('aria-pressed',String(open));
    toggle.textContent=open?'返回雕塑':'星域航行';
    if(open){spatial.select(index,false);spatial.reset();mapRoot?.querySelector<HTMLElement>('[data-space-stage]')?.focus({preventScroll:true});}
    else spatial.suspend();
    schedule();
  }
  if(spatial&&toggle){toggle.hidden=false;toggle.addEventListener('click',()=>setMap(!mapOpen),{signal});}
  function update(){
    if(!dirty)return;
    dirty=false;
    const act=brandAct(progress);
    if(act!==lastAct){
      lastAct=act;
      panels[index].querySelectorAll<HTMLElement>('[data-gallery-cue]').forEach((cue,n)=>{cue.hidden=n!==act;});
    }
    syncScaleLinks(panels[index],progress);
    const lab=panels[index].querySelector<HTMLAnchorElement>('[data-gallery-engineering]');
    const p=phaseToken(progress);
    if(lab&&lab.dataset.phaseReady!==p){
      const slug=panels[index].dataset.galleryPanel,step=panels[index].dataset.galleryStops?.split(',')[act];
      const url=new URL(lab.href);
      url.searchParams.set('phase',p);
      url.searchParams.set('experiment','v1:'+slug+':normal:'+step);
      lab.href=url.pathname+url.search+url.hash;lab.dataset.phaseReady=p;
    }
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
      const slider=button.closest('[data-voyage-chapter]')?.querySelector<HTMLInputElement>('[data-voyage-progress]');
      const incoming=deepLinked?readPhase(new URLSearchParams(location.search).get('phase')):undefined;
      progress=incoming??(!deepLinked&&slider?slider.valueAsNumber/Number(slider.max):1);
      setMap(false);
      dialog.showModal();
      update();
      schedule();
    },{signal});
  }
  selectors.forEach((button,i)=>button.addEventListener('click',()=>{if(mapOpen)spatial?.select(i);else select(i);},{signal}));
  dialog.querySelector('[data-gallery-close]')?.addEventListener('click',()=>dialog.close(),{signal});
  dialog.querySelector('[data-gallery-prev]')?.addEventListener('click',()=>select(index-1),{signal});
  dialog.querySelector('[data-gallery-next]')?.addEventListener('click',()=>select(index+1),{signal});
  dialog.querySelector('[data-gallery-reset]')?.addEventListener('click',()=>{clearPointers();view=initialInspection();changed();},{signal});
  dialog.addEventListener('close',()=>{
    returnSymbol();
    if(deepLinked){const url=new URL(location.href);url.searchParams.delete('gallery');url.searchParams.delete('phase');history.replaceState(history.state,'',url);deepLinked=false;}
    clearPointers();
    setMap(false);
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
    trigger=undefined;
    schedule();
  },{signal});
  phase.addEventListener('input',()=>{clearPointers();progress=phase.valueAsNumber/1000;changed();},{signal});
  zoom.addEventListener('input',()=>{clearPointers();view=inspectZoom(view,zoom.valueAsNumber/100/view.zoom);changed();},{signal});
  function step(key:string){
    const deltas:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const d=deltas[key];
    if(d||['+','=','-','Home'].includes(key))clearPointers();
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
    stopGlide();
    gestureSize=Math.max(1,Math.min(host.clientWidth,host.clientHeight));
    pointerTime=event.timeStamp;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    try { host.setPointerCapture(event.pointerId); } catch { pointers.delete(event.pointerId); return; }
    host.dataset.dragging='';
  },{signal});
  function move(event:PointerEvent){
    const previous=pointers.get(event.pointerId);
    if(!previous)return;
    const next={x:event.clientX,y:event.clientY};
    if(pointers.size===2){
      const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1];
      if(other){
        const before=inspectDistance(previous,other),after=inspectDistance(next,other);
        if(before>2&&after>2)view=inspectZoom(view,after/before);
      }
    }else{
      const dx=next.x-previous.x,dy=next.y-previous.y;
      view=inspectRotate(view,dx,dy,gestureSize);
      if(dx||dy)sample={dx,dy,dt:event.timeStamp-pointerTime,at:event.timeStamp};
    }
    pointerTime=event.timeStamp;
    pointers.set(event.pointerId,next);
    changed();
  }
  host.addEventListener('pointermove',move,{signal});
  const end=(event:PointerEvent)=>{
    if(!pointers.has(event.pointerId))return;
    if(event.type==='pointerup'){
      const old=pointers.get(event.pointerId)!;
      if(old.x!==event.clientX||old.y!==event.clientY)move(event);
      // 仅触屏/笔的主动旋转松手后启用惯性；鼠标精确停靠。
      if(pointers.size===1&&event.pointerType!=='mouse'&&!motion.matches&&sample){
        glide=inspectionGlide(view,sample.dx,sample.dy,sample.dt,event.timeStamp-sample.at,gestureSize,performance.now());
        if(glide){host.dataset.gliding='';changed();}
      }
    }
    pointers.delete(event.pointerId);sample=null;pointerTime=event.timeStamp;
    if(!pointers.size)delete host.dataset.dragging;
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)host.addEventListener(type,end,{signal});
  host.addEventListener('wheel',event=>{
    // 仅展厅的观察区域拦截滚轮；不拦截浏览器 Ctrl/Meta 缩放。
    if(event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    clearPointers();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?host.clientHeight:1);
    view=inspectZoom(view,Math.exp(-Math.max(-250,Math.min(250,delta))*.002));
    changed();
  },{passive:false,signal});
  const resize=new ResizeObserver(()=>{if(dialog.open)schedule();});
  resize.observe(host);
  motion.addEventListener('change',()=>{clearPointers();changed();},{signal});
  window.addEventListener('blur',()=>{clearPointers();changed();},{signal});
  signal.addEventListener('abort',()=>{resize.disconnect();clearPointers();returnSymbol();if(dialog.open)dialog.close();},{once:true});
  // 独立星图明确点击展厅链接后，原生 URL 保留星域定位；关闭展厅移除打开参数。
  const requested=new URL(location.href).searchParams.get('gallery');
  if(requested){
    const opener=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-gallery-open]')).find(button=>button.dataset.galleryOpen===requested);
    if(opener){deepLinked=true;opener.scrollIntoView({block:'center',behavior:'instant'});opener.click();}
  }
  return {
    get open(){return dialog.open;},
    frame(now:number):BrandFrame|null{
      if(mapOpen){if(spatial?.frame(now))schedule();return null;}
      if(glide){const next=glideFrame(glide,now);view=next.view;dirty=true;if(next.active)schedule();else stopGlide();}
      update();
      if(motion.matches)return null;
      const panel=panels[index],kind=panel.dataset.galleryKind;
      if(!isBrandKind(kind))return null;
      const rect=host.getBoundingClientRect();
      if(!rect.width||!rect.height)return null;
      return {host,kind,color:panel.dataset.galleryColor??'#d6e2f8',width:rect.width,height:rect.height,
        progress,x:0,y:0,inspection:view};
    },
    suspend(){clearPointers();spatial?.suspend();},
  };
}
