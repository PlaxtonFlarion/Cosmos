import { atlasHome,atlasTurn,atlasZoom,atlasPoint,atlasFocus,atlasFlight,atlasRoutePoint,atlasRouteFlight,routeProgress,atlasProjector,type AtlasCamera,type SpacePoint } from './atlas-space.ts';

import {mountObservationGesture} from './observation-gesture.ts';
import {wheelFactor} from './gesture-motion.ts';
import {atlasHandoff,phaseHref} from './scale-journey.ts';

/** 同一投影模型用于独立星图与展厅；Canvas 只绘制光场，星域仍是可操作的原生按钮。 */
export function mountSpatialAtlas(root:HTMLElement,schedule:()=>void,signal:AbortSignal,motion:MediaQueryList,options?:{enter?:(index:number)=>void;phase?:(index:number)=>number|undefined;selected?:(index:number)=>void}){
  const viewport=root.querySelector<HTMLElement>('[data-space-stage]');
  const canvas=root.querySelector<HTMLCanvasElement>('[data-space-canvas]');
  const nodes=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-space-node]'));
  const picks=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-space-pick]'));
  const summary=root.querySelector<HTMLElement>('[data-space-panel]');
  const tourButton=root.querySelector<HTMLButtonElement>('[data-space-tour]');
  if(!viewport||!canvas||!summary||nodes.length!==6||picks.length!==nodes.length)return;
  const panel=summary;
  const name=panel.querySelector<HTMLElement>('[data-space-name]');
  const title=panel.querySelector<HTMLElement>('[data-space-title]');
  const line=panel.querySelector<HTMLElement>('[data-space-line]');
  const macro=panel.querySelector<HTMLAnchorElement>('[data-space-macro]');
  const micro=panel.querySelector<HTMLAnchorElement>('[data-space-micro]');
  const detail=panel.querySelector<HTMLAnchorElement>('[data-space-detail]');
  const gallery=panel.querySelector<HTMLAnchorElement>('[data-space-gallery]');
  const stage=viewport,surface=canvas;
  const origin=stage.querySelector<HTMLElement>('.space-center');
  const points=nodes.map((node,i)=>atlasPoint(Number(node.dataset.x),Number(node.dataset.y),i));
  const colors=nodes.map(node=>node.dataset.color??'#d6e2f8');
  const ctx=surface.getContext('2d');
  const stars=Array.from({length:144},(_,i):SpacePoint=>{
    const a=i*2.399963229728653,r=.4+3.6*Math.sqrt((i+.5)/144);
    return [Math.cos(a)*r,Math.sin(a)*r*.7,((i*37)%101)/100*3-1.5];
  });
  const rings=[1.55,2.5].map(radius=>Array.from({length:49},(_,i):SpacePoint=>{
    const a=i/48*Math.PI*2;
    return [Math.cos(a)*radius,Math.sin(a)*radius*.53,Math.sin(a)*.26];
  }));
  const routes=points.slice(1).map((_,leg)=>Array.from({length:25},(_,i)=>atlasRoutePoint(points,leg,i/24)));
  let camera=atlasHome(),selected=0,dirty=true,touring=false;
  let beacon:SpacePoint|undefined;
  let flight:{from:AtlasCamera;to:AtlasCamera;start:number|null;leg?:number}|undefined;
  let lastWidth=0,lastHeight=0,lastRatio=0;
  const changed=()=>{dirty=true;schedule();};
  const inGallery=!!root.closest('.brand-gallery');
  const params=new URLSearchParams(location.search);
  const incoming=inGallery?undefined:atlasHandoff(nodes.map(node=>node.dataset.spaceNode??''),location.hash,params.get('phase'),params.get('sector'));
  const gesture=mountObservationGesture(stage,signal,motion,{
    get:()=>camera,set:next=>{camera=next;changed();},rotate:atlasTurn,
    zoom:inGallery?atlasZoom:undefined,takeover:stopFlight,
  });
  const stopDrag=gesture.cancel;
  function stopFlight(){
    flight=undefined;beacon=undefined;touring=false;
    if(tourButton){tourButton.textContent=motion.matches?'下一星域':'连续航行';tourButton.setAttribute('aria-pressed','false');}
    changed();
  }
  function select(index:number,animate=true,keepTour=false){
    if(!Number.isInteger(index)||index<0||index>=points.length)return;
    const previous=selected;
    if(!keepTour){stopFlight();stopDrag();}
    selected=index;
    nodes.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)));
    picks.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)));
    const node=nodes[index],slug=node.dataset.spaceNode??'';
    panel.dataset.spacePanel=slug;
    panel.style.setProperty('--sector',colors[index]);
    if(name)name.textContent='DESTINATION / '+(node.dataset.name??'');
    if(title)title.textContent=node.dataset.title??'';
    if(line)line.textContent=node.dataset.line??'';
    const phase=options?.phase?.(index)??(incoming?.index===index?incoming.phase:undefined);
    if(macro&&node.dataset.macro)macro.href=phaseHref(node.dataset.macro,phase);
    if(micro&&node.dataset.micro)micro.href=phaseHref(node.dataset.micro,phase);
    if(detail&&node.dataset.anchor)detail.href='#'+node.dataset.anchor;
    if(gallery)gallery.href=phaseHref('/?gallery='+encodeURIComponent(slug)+'#voyage-'+slug,phase);
    options?.selected?.(index);
    const target=atlasFocus(points[index]);
    if(animate&&!motion.matches)flight={from:camera,to:target,start:null,leg:index===previous+1?previous:undefined};
    else {flight=undefined;camera=target;}
    changed();
  }
  function reset(){
    stopFlight();stopDrag();camera=atlasHome();changed();
  }
  function beginTour(){
    if(touring){stopFlight();return;}
    if(motion.matches){select((selected+1)%points.length,false);return;}
    stopDrag();touring=true;
    if(tourButton){tourButton.textContent='停止航行';tourButton.setAttribute('aria-pressed','true');}
    // 先从当前观察姿态平滑聚焦当前星域；末站重播从首站开始，不伪造闭环航线。
    select(selected===points.length-1?0:selected,true,true);
  }
  function frame(now:number){
    if(root.hidden||!stage.getClientRects().length)return false;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return false;
    const ratio=Math.min(1.5,window.devicePixelRatio||1,Math.sqrt(750000/(w*h)));
    const gliding=gesture.frame(now);
    if(flight){
      if(flight.start===null)flight.start=now;
      const leg=flight.leg;
      const progress=motion.matches?1:Math.max(0,Math.min(1,(now-flight.start)/(leg===undefined?480:1250)));
      camera=leg===undefined?atlasFlight(flight.from,flight.to,progress):atlasRouteFlight(points,leg,flight.from,progress);
      beacon=leg===undefined?undefined:atlasRoutePoint(points,leg,routeProgress(progress));
      dirty=true;
      if(progress===1){
        flight=undefined;beacon=undefined;
        if(touring&&selected<points.length-1&&!motion.matches)select(selected+1,true,true);
        else if(touring)stopFlight();
      }
    }
    if(!dirty&&w===lastWidth&&h===lastHeight&&ratio===lastRatio)return !!flight||gliding;
    dirty=false;
    const resize=w!==lastWidth||h!==lastHeight||ratio!==lastRatio;
    lastWidth=w;lastHeight=h;lastRatio=ratio;
    const project=atlasProjector(camera,w,h),positions=points.map(project);
    nodes.forEach((node,i)=>{
      const point=positions[i];
      // 保留指尖点击空间；极窄视口另有等宽星域选择栏。
      node.style.left=Math.max(36,Math.min(w-36,point.x)).toFixed(2)+'px';
      node.style.top=Math.max(32,Math.min(h-44,point.y)).toFixed(2)+'px';
      node.style.zIndex=String(Math.round(20+point.depth*4)+(i===selected?30:0));
      node.style.setProperty('--star-size',Math.max(16,Math.min(30,22*point.perspective)).toFixed(1)+'px');
    });
    if(origin){const point=project([0,0,0]);origin.style.left=point.x.toFixed(2)+'px';origin.style.top=point.y.toFixed(2)+'px';}
    stage.dataset.cameraYaw=camera.yaw.toFixed(3);
    stage.dataset.cameraPitch=camera.pitch.toFixed(3);
    stage.dataset.cameraZoom=camera.zoom.toFixed(3);
    stage.dataset.spaceSelected=nodes[selected].dataset.spaceNode??'';
    stage.dataset.cameraFlight=flight?'active':'idle';
    stage.dataset.spaceTour=touring?'active':'idle';
    if(flight?.leg!==undefined)stage.dataset.spaceLeg=String(flight.leg);else delete stage.dataset.spaceLeg;
    if(ctx){
      if(resize){surface.width=Math.round(w*ratio);surface.height=Math.round(h*ratio);}
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,w,h);
      for(const star of stars){
        const pos=project(star);
        if(pos.x<0||pos.x>w||pos.y<0||pos.y>h)continue;
        ctx.fillStyle=pos.depth>0?'#c7d8f69c':'#93a9cf50';
        ctx.beginPath();ctx.arc(pos.x,pos.y,Math.max(.35,.7*pos.perspective),0,Math.PI*2);ctx.fill();
      }
      for(const ring of rings){
        ctx.beginPath();
        ring.forEach((point,i)=>{const pos=project(point);if(i===0)ctx.moveTo(pos.x,pos.y);else ctx.lineTo(pos.x,pos.y);});
        ctx.strokeStyle='#99b3de20';ctx.lineWidth=1;ctx.stroke();
      }
      ctx.setLineDash([3,6]);ctx.lineWidth=1.2;
      routes.forEach((route,i)=>{
        ctx.beginPath();route.forEach((point,j)=>{const pos=project(point);if(j===0)ctx.moveTo(pos.x,pos.y);else ctx.lineTo(pos.x,pos.y);});
        ctx.strokeStyle=i===flight?.leg?colors[selected]+'e0':'#9bb5db40';ctx.stroke();
      });
      ctx.setLineDash([]);
      if(beacon){
        const pos=project(beacon);
        ctx.strokeStyle=colors[selected];ctx.lineWidth=2;ctx.beginPath();ctx.arc(pos.x,pos.y,7,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle='#f2f8ff';ctx.beginPath();ctx.arc(pos.x,pos.y,2.5,0,Math.PI*2);ctx.fill();
      }
      positions.forEach((pos,i)=>{
        const radius=(i===selected?55:33)*pos.perspective;
        const gradient=ctx.createRadialGradient(pos.x,pos.y,0,pos.x,pos.y,radius);
        gradient.addColorStop(0,colors[i]+(i===selected?'60':'29'));gradient.addColorStop(1,colors[i]+'00');
        ctx.fillStyle=gradient;ctx.fillRect(pos.x-radius,pos.y-radius,radius*2,radius*2);
      });
    }
    return !!flight||gliding;
  }
  nodes.forEach((node,i)=>node.addEventListener('click',()=>select(i),{signal}));
  picks.forEach((node,i)=>node.addEventListener('click',()=>select(i),{signal}));
  for(const button of root.querySelectorAll<HTMLButtonElement>('[data-space-enter]')){
    button.addEventListener('click',()=>{stopFlight();stopDrag();options?.enter?.(selected);},{signal});
  }
  root.querySelector('[data-space-reset]')?.addEventListener('click',reset,{signal});
  tourButton?.addEventListener('click',beginTour,{signal});
  window.addEventListener('blur',()=>{stopFlight();stopDrag();},{signal});
  // 独立星图保留页面滚动和浏览器缩放，展厅地图才接管滚轮与双指。
  if(inGallery)stage.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey)return;
    event.preventDefault();stopFlight();stopDrag();
    camera=atlasZoom(camera,wheelFactor(event.deltaY,event.deltaMode,stage.clientHeight));changed();
  },{passive:false,signal});
  stage.addEventListener('keydown',event=>{
    if(event.target!==stage)return;
    const deltas:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(event.key==='Home'){reset();event.preventDefault();return;}
    const delta=deltas[event.key],factor=event.key==='-'?1/1.12:event.key==='+'||event.key==='='?1.12:0;
    if(!delta&&!factor)return;
    stopFlight();stopDrag();camera=delta?atlasTurn(camera,delta[0],delta[1],12):atlasZoom(camera,factor);changed();event.preventDefault();
  },{signal});
  const resize=new ResizeObserver(()=>{if(stage.getClientRects().length)changed();});
  resize.observe(stage);
  const visibility=new IntersectionObserver(entries=>{
    if(!entries[0]?.isIntersecting&&(flight||gesture.active)){stopFlight();stopDrag();}
  });
  visibility.observe(stage);
  motion.addEventListener('change',()=>{
    stopDrag();
    if(motion.matches&&flight){camera=flight.to;stopFlight();}
    if(tourButton)tourButton.textContent=motion.matches?'下一星域':'连续航行';
    changed();
  },{signal});
  signal.addEventListener('abort',()=>{resize.disconnect();visibility.disconnect();stopDrag();flight=undefined;},{once:true});
  select(incoming?.index??0,false);if(!incoming)camera=atlasHome();
  if(tourButton){tourButton.hidden=false;tourButton.textContent=motion.matches?'下一星域':'连续航行';}
  changed();
  return {select,frame,reset,suspend(){stopFlight();stopDrag();dirty=true;}};
}
