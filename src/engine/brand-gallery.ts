import { mountSpatialAtlas } from './spatial-atlas.ts';
import { brandAct,phaseToken,readPhase } from './brand-timeline.ts';
import {syncScaleLinks} from './scale-journey.ts';
import { isBrandKind, type BrandFrame } from './brand-stage.ts';
import { initialInspection,inspectRotate,inspectZoom } from './brand-inspection.ts';
import {mountObservationGesture} from './observation-gesture.ts';
import {wheelFactor} from './gesture-motion.ts';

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
  // 仅当前模态会话有效，不写入 URL 或浏览器持久存储。
  const observations=new Map<number,{progress:number;view:ReturnType<typeof initialInspection>}>();
  function remember(){observations.set(index,{progress,view:{...view}});}
  function syncSelection(i:number){selectors.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));}
  let mapOpen=false;
  // 同一 SVG 节点在首页和模态展厅之间借用，禁止复制渐变 ID。
  let borrowed:{node:SVGElement;parent:HTMLElement}|undefined;
  let deepLinked=false;
  let trigger:HTMLButtonElement|undefined;
  let lastAct=-1,dirty=true;
  function changed(){dirty=true;schedule();}
  const gesture=mountObservationGesture(host,signal,motion,{
    get:()=>view,set:next=>{view=next;changed();},rotate:inspectRotate,zoom:inspectZoom,
  });
  const clearPointers=gesture.cancel;
  function returnSymbol(){
    if(borrowed){borrowed.parent.append(borrowed.node);borrowed=undefined;}
  }
  function select(i:number,initial?:number){
    clearPointers();
    if(initial===undefined)remember();else observations.clear();
    returnSymbol();
    index=(i+panels.length)%panels.length;
    const saved=observations.get(index);
    progress=initial??saved?.progress??1;view=saved?{...saved.view}:initialInspection();lastAct=-1;
    panels.forEach((panel,n)=>{panel.hidden=n!==index;});
    marks.forEach((mark,n)=>{mark.hidden=n!==index;});
    const slug=panels[index].dataset.galleryPanel;
    const original=Array.from(root.querySelectorAll<HTMLElement>('[data-voyage-chapter]')).find(chapter=>chapter.dataset.voyageChapter===slug)?.querySelector<HTMLElement>('[data-brand-view]');
    const symbol=original?.querySelector<SVGElement>(':scope > .brand-symbol');
    if(original&&symbol){borrowed={node:symbol,parent:original};marks[index].append(symbol);}
    syncSelection(index);
    title.textContent=panels[index].dataset.galleryTitle??'宇宙展厅';
    dialog.style.setProperty('--chapter',panels[index].dataset.galleryColor??'#d6e2f8');
    // 离散章节选择同步提交内容与链接，连续手势仍交给原帧队列。
    changed();update();
  }
  const mapRoot=map?.querySelector<HTMLElement>('[data-spatial-atlas]');
  const spatial=mapRoot?mountSpatialAtlas(mapRoot,schedule,signal,motion,{
    enter:i=>{select(i);setMap(false);host.focus({preventScroll:true});},
    phase:i=>i===index?progress:observations.get(i)?.progress,
    selected:i=>{if(mapOpen)syncSelection(i);},
  }):undefined;
  function setMap(open:boolean){
    if(!spatial||!map||!body||!toggle)return;
    mapOpen=open;
    clearPointers();
    map.hidden=!open;body.hidden=open;
    toggle.setAttribute('aria-pressed',String(open));
    toggle.textContent=open?'返回雕塑':'星域航行';
    if(open){remember();spatial.select(index,false);spatial.reset();mapRoot?.querySelector<HTMLElement>('[data-space-stage]')?.focus({preventScroll:true});}
    else {spatial.suspend();syncSelection(index);}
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
      if(slug&&step!==undefined){
        lab.href='/microcosm/'+slug+'/?phase='+p+'&experiment=v1:'+slug+':normal:'+step+'#mechanisms';
        lab.dataset.phaseReady=p;
      }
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
      const slider=button.closest('[data-voyage-chapter]')?.querySelector<HTMLInputElement>('[data-voyage-progress]');
      const incoming=deepLinked?readPhase(new URLSearchParams(location.search).get('phase')):undefined;
      select(i,incoming??(!deepLinked&&slider?slider.valueAsNumber/Number(slider.max):1));
      setMap(false);
      dialog.showModal();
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
    setMap(false);observations.clear();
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
  host.addEventListener('wheel',event=>{
    // 仅展厅的观察区域拦截滚轮；不拦截浏览器 Ctrl/Meta 缩放。
    if(event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    clearPointers();
    view=inspectZoom(view,wheelFactor(event.deltaY,event.deltaMode,host.clientHeight));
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
      if(gesture.frame(now))schedule();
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
