import { atlasHome,atlasTurn,atlasPoint,atlasFocus,atlasFlight,projectAtlas,type AtlasCamera,type SpacePoint } from './atlas-space.ts';

/** 同一投影模型用于独立星图与展厅；Canvas 只绘制光场，星域仍是可操作的原生按钮。 */
export function mountSpatialAtlas(root:HTMLElement,schedule:()=>void,signal:AbortSignal,motion:MediaQueryList,onEnter?:(index:number)=>void){
  const viewport=root.querySelector<HTMLElement>('[data-space-stage]');
  const canvas=root.querySelector<HTMLCanvasElement>('[data-space-canvas]');
  const nodes=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-space-node]'));
  const picks=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-space-pick]'));
  const summary=root.querySelector<HTMLElement>('[data-space-panel]');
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
  let camera=atlasHome(),selected=0,dirty=true;
  let flight:{from:AtlasCamera;to:AtlasCamera;start:number|null}|undefined;
  let drag:{id:number;x:number;y:number;size:number}|undefined;
  let lastWidth=0,lastHeight=0,lastRatio=0;
  const changed=()=>{dirty=true;schedule();};
  function stopDrag(){
    const id=drag?.id;drag=undefined;
    if(id!==undefined&&stage.hasPointerCapture(id))stage.releasePointerCapture(id);
    delete stage.dataset.dragging;
  }
  function select(index:number,animate=true){
    if(!Number.isInteger(index)||index<0||index>=points.length)return;
    selected=index;
    nodes.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)));
    picks.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)));
    const node=nodes[index],slug=node.dataset.spaceNode??'';
    panel.dataset.spacePanel=slug;
    panel.style.setProperty('--sector',colors[index]);
    if(name)name.textContent='DESTINATION / '+(node.dataset.name??'');
    if(title)title.textContent=node.dataset.title??'';
    if(line)line.textContent=node.dataset.line??'';
    if(macro&&node.dataset.macro)macro.href=node.dataset.macro;
    if(micro&&node.dataset.micro)micro.href=node.dataset.micro;
    if(detail&&node.dataset.anchor)detail.href='#'+node.dataset.anchor;
    if(gallery)gallery.href='/?gallery='+encodeURIComponent(slug)+'#voyage-'+slug;
    const target=atlasFocus(points[index]);
    if(animate&&!motion.matches)flight={from:camera,to:target,start:null};
    else {flight=undefined;camera=target;}
    changed();
  }
  function reset(){
    flight=undefined;camera=atlasHome();changed();
  }
  function frame(now:number){
    if(root.hidden||!stage.getClientRects().length)return false;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return false;
    const ratio=Math.min(1.5,window.devicePixelRatio||1,Math.sqrt(750000/(w*h)));
    if(flight){
      if(flight.start===null)flight.start=now;
      const progress=motion.matches?1:Math.max(0,Math.min(1,(now-flight.start)/480));
      camera=atlasFlight(flight.from,flight.to,progress);
      dirty=true;
      if(progress===1)flight=undefined;
    }
    if(!dirty&&w===lastWidth&&h===lastHeight&&ratio===lastRatio)return !!flight;
    dirty=false;
    const resize=w!==lastWidth||h!==lastHeight||ratio!==lastRatio;
    lastWidth=w;lastHeight=h;lastRatio=ratio;
    const positions=points.map(point=>projectAtlas(point,camera,w,h));
    nodes.forEach((node,i)=>{
      const point=positions[i];
      // 保留指尖点击空间；极窄视口另有等宽星域选择栏。
      node.style.left=Math.max(36,Math.min(w-36,point.x)).toFixed(2)+'px';
      node.style.top=Math.max(32,Math.min(h-44,point.y)).toFixed(2)+'px';
      node.style.zIndex=String(Math.round(20+point.depth*4)+(i===selected?30:0));
      node.style.setProperty('--star-size',Math.max(16,Math.min(30,22*point.perspective)).toFixed(1)+'px');
    });
    stage.dataset.cameraYaw=camera.yaw.toFixed(3);
    stage.dataset.cameraPitch=camera.pitch.toFixed(3);
    stage.dataset.spaceSelected=nodes[selected].dataset.spaceNode??'';
    stage.dataset.cameraFlight=flight?'active':'idle';
    if(ctx){
      if(resize){surface.width=Math.round(w*ratio);surface.height=Math.round(h*ratio);}
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,w,h);
      for(const star of stars){
        const pos=projectAtlas(star,camera,w,h);
        if(pos.x<0||pos.x>w||pos.y<0||pos.y>h)continue;
        ctx.fillStyle=pos.depth>0?'#c7d8f69c':'#93a9cf50';
        ctx.beginPath();ctx.arc(pos.x,pos.y,Math.max(.35,.7*pos.perspective),0,Math.PI*2);ctx.fill();
      }
      for(const ring of rings){
        ctx.beginPath();
        ring.forEach((point,i)=>{const pos=projectAtlas(point,camera,w,h);if(i===0)ctx.moveTo(pos.x,pos.y);else ctx.lineTo(pos.x,pos.y);});
        ctx.strokeStyle='#99b3de20';ctx.lineWidth=1;ctx.stroke();
      }
      ctx.setLineDash([3,6]);ctx.lineWidth=1.2;
      positions.slice(1).forEach((pos,i)=>{
        ctx.beginPath();ctx.moveTo(positions[i].x,positions[i].y);ctx.lineTo(pos.x,pos.y);
        ctx.strokeStyle=i===selected||i+1===selected?colors[selected]+'90':'#9bb5db40';ctx.stroke();
      });
      ctx.setLineDash([]);
      positions.forEach((pos,i)=>{
        const radius=(i===selected?55:33)*pos.perspective;
        const gradient=ctx.createRadialGradient(pos.x,pos.y,0,pos.x,pos.y,radius);
        gradient.addColorStop(0,colors[i]+(i===selected?'60':'29'));gradient.addColorStop(1,colors[i]+'00');
        ctx.fillStyle=gradient;ctx.fillRect(pos.x-radius,pos.y-radius,radius*2,radius*2);
      });
    }
    return !!flight;
  }
  nodes.forEach((node,i)=>node.addEventListener('click',()=>select(i),{signal}));
  picks.forEach((node,i)=>node.addEventListener('click',()=>select(i),{signal}));
  for(const button of root.querySelectorAll<HTMLButtonElement>('[data-space-enter]')){
    button.addEventListener('click',()=>onEnter?.(selected),{signal});
  }
  root.querySelector('[data-space-reset]')?.addEventListener('click',reset,{signal});
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||(event.target instanceof Element&&event.target.closest('button')))return;
    flight=undefined;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,size:Math.max(1,Math.min(stage.clientWidth,stage.clientHeight))};
    try{stage.setPointerCapture(event.pointerId);}catch{drag=undefined;return;}
    stage.dataset.dragging='';
  },{signal});
  stage.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    camera=atlasTurn(camera,event.clientX-drag.x,event.clientY-drag.y,drag.size);
    drag.x=event.clientX;drag.y=event.clientY;changed();
  },{signal});
  const end=(event:PointerEvent)=>{if(drag?.id===event.pointerId)stopDrag();};
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)stage.addEventListener(type,end,{signal});
  stage.addEventListener('keydown',event=>{
    if(event.target!==stage)return;
    const deltas:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(event.key==='Home'){reset();event.preventDefault();return;}
    const delta=deltas[event.key];if(!delta)return;
    flight=undefined;camera=atlasTurn(camera,delta[0],delta[1],12);changed();event.preventDefault();
  },{signal});
  const resize=new ResizeObserver(()=>{if(stage.getClientRects().length)changed();});
  resize.observe(stage);
  motion.addEventListener('change',()=>{
    if(motion.matches&&flight){camera=flight.to;flight=undefined;}
    changed();
  },{signal});
  signal.addEventListener('abort',()=>{resize.disconnect();stopDrag();flight=undefined;},{once:true});
  select(0,false);camera=atlasHome();changed();
  return {select,frame,reset,suspend(){flight=undefined;stopDrag();dirty=true;}};
}
