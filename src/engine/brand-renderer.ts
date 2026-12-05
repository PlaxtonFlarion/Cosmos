import { createBrandFusion } from './brand-fusion';
import { WebGLRenderer, Scene, PerspectiveCamera } from 'three';
import { createBrandEnvironment } from './brand-environment';
import { createBrandCache } from './brand-cache';
import { createSculpture, type Sculpture } from './brand-sculptures';
import { adaptiveQuality } from './render-policy';
import {createGpuTiming} from './gpu-timing';
import {cinemaRig,blendRig} from './brand-world';
import {blendDimensionOptics} from './dimension-lens';
import {traversalCamera,traversalFlight} from './traversal-camera';
import {radianceState} from './radiance';
import {releaseAll} from './render-resources';
import { brandOptics,cinemaFraming,blendFraming,framingOffset } from './brand-choreography';
import type { BrandFrame, BrandRenderer } from './brand-stage';

/** 六个标识共享一张透明画布和一个 WebGL 上下文；当前与最近一个雕塑共用有限缓存。 */
export function createBrandRenderer(): BrandRenderer {
  const canvas = document.createElement('canvas');
  canvas.className = 'brand-webgl';
  canvas.setAttribute('aria-hidden','true');
  canvas.hidden = true;
  const renderer = new WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'low-power' });
  renderer.setClearColor(0x000000,0);
  const quality=adaptiveQuality(),timing=createGpuTiming(renderer.getContext() as WebGL2RenderingContext);
  renderer.debug.checkShaderErrors = true;
  let failed = false;
  renderer.debug.onShaderError = () => { failed = true; };
  const scene = new Scene();
  const environment = createBrandEnvironment();
  scene.add(environment.root);
  const cache = createBrandCache<Sculpture>(key => {
    const [kind,color] = key.split(':');
    return createSculpture(kind as BrandFrame['kind'],color);
  }, item => item.dispose());
  const camera = new PerspectiveCamera(34,1,.1,30);
  camera.position.set(0,0,5.8);
  let sculpture: Sculpture | undefined;
  let pair: [Sculpture,Sculpture]|undefined;
  let fusion:ReturnType<typeof createBrandFusion>|undefined;
  let fusionKey='';
  let active: BrandFrame | null = null;
  let wake:(()=>void)|undefined;
  let model = '';
  let last = '';
  let width = 0, height = 0, ratio = 0;
  let lost = false, disposed = false;
  function hide() {
    if (active) { delete active.host.dataset.brandReady; delete active.host.dataset.brandPhase; delete active.host.dataset.brandWorld; delete active.host.dataset.brandFusion; delete active.host.dataset.brandQuality; }
    canvas.hidden = true;
    delete canvas.dataset.renderModels;
  }
  function detachModel() {
    if (sculpture) scene.remove(sculpture.root);
    sculpture = undefined;
    if(pair){for(const item of pair)scene.remove(item.root);pair=undefined;}
    if(fusion)fusion.root.visible=false;
    environment.root.visible=true;
    model = '';
  }
  function clearModel() {
    detachModel();
    const old=fusion;fusion=undefined;fusionKey='';
    releaseAll([()=>cache.clear(),()=>{if(old){scene.remove(old.root);old.dispose();}}]);
  }
  function park(){
    timing.reset();quality.reset();
    try{clearModel();}finally{renderer.renderLists.dispose();}
    // 离屏不保留大绘制缓冲区；上下文及轻量环境仍可复用。
    if(!lost)renderer.setDrawingBufferSize(1,1,1);
    width=height=ratio=0;last='';
  }
  let drawnQuality=quality.name;
  function draw(frame: BrandFrame) {
    if (lost || failed || disposed) return;
    try {
      const target=frame.fusion;
      const sourceKey=frame.kind+':'+frame.color;
      const key=target?sourceKey+'>'+target.kind+':'+target.color:sourceKey;
      if(model!==key){
        timing.reset();quality.reset();
        detachModel();
        if(target){
          const [from,to]=cache.acquire([sourceKey,target.kind+':'+target.color]);
          pair=[from,to];
          if(!fusion){fusion=createBrandFusion();scene.add(fusion.root);}
          pair.forEach(item=>{item.pose(1,0,0,1);item.root.visible=true;scene.add(item.root);});
          if(fusionKey!==key){pair[0].triangles(fusion.from);pair[1].triangles(fusion.to);fusion.prepare(frame.color,target.color);fusionKey=key;}
          environment.root.visible=true;
        }else{
          sculpture=cache.get(sourceKey);sculpture.root.visible=true;scene.add(sculpture.root);
        }
        model=key;
      }
      if (canvas.parentElement !== frame.host) frame.host.append(canvas);
      const w = Math.max(1,Math.round(frame.width)), h = Math.max(1,Math.round(frame.height));
      const dpr = quality.ratio(w,h,devicePixelRatio);
      if (w !== width || h !== height || dpr !== ratio) {
        if(w!==width||h!==height){quality.reset();timing.reset();}
        renderer.setDrawingBufferSize(w,h,dpr);
        camera.aspect = w/h;
        width=w; height=h; ratio=dpr;
      }
      const signature = [key,w,h,dpr,quality.tier,frame.progress,frame.x,frame.y,frame.inspection?.yaw,frame.inspection?.pitch,frame.inspection?.zoom].join(':');
      if (signature !== last) {
        const shot=sculpture?.pose(frame.progress,frame.x,frame.y,dpr,frame.inspection);
        if(shot)sculpture?.reveal(shot.solid);
        let rig=cinemaRig(frame.kind,target?1:frame.progress),transition=0;
        let optics=brandOptics(frame.kind,target?1:frame.progress,camera.aspect,Boolean(frame.inspection));
        let framing=cinemaFraming(frame.kind,target?1:frame.progress,camera.aspect,Boolean(frame.inspection));
        if(target&&pair&&fusion){
          const p=fusion.pose(frame.progress),end=brandOptics(target.kind,1,camera.aspect);
          optics=blendDimensionOptics(optics,end,p.mix);
          transition=p.mix;
          framing=blendFraming(framing,cinemaFraming(target.kind,1,camera.aspect),transition);
          rig=blendRig(rig,cinemaRig(target.kind,1),transition);
          pair[0].root.visible=p.source>.001;pair[1].root.visible=p.target>.001;
          pair[0].reveal(p.source);pair[1].reveal(p.target);
        }
        // 航行使用实际相机位置与正交上方向，而非仅旋转雕塑或背景。
        const flight=traversalFlight(frame.kind,frame.progress,target?.kind,Boolean(frame.inspection));
        const route=traversalCamera(optics,flight);optics=route.optics;
        camera.position.set(...route.eye);camera.up.set(...route.up);camera.lookAt(0,0,0);
        const far=Math.max(30,optics.distance+12);
        if(target){fusion?.focus(optics.focus,framing[2]);pair?.forEach(item=>item.focus(optics.focus,framing[2]));}
        const zoom=frame.inspection?.zoom??1;
        // 偏轴构图只修改投影，避免移动场景导致粒子、雕塑及融合坐标不一致。
        const [offsetX,offsetY]=framingOffset(framing,w,h),view=camera.view;
        if(camera.fov!==optics.fov||camera.zoom!==zoom||camera.far!==far||!view||
          view.fullWidth!==w||view.fullHeight!==h||view.offsetX!==offsetX||view.offsetY!==offsetY){
          camera.fov=optics.fov;camera.zoom=zoom;camera.far=far;camera.filmOffset=0;
          camera.setViewOffset(w,h,offsetX,offsetY,w,h);
        }
        const radiance=radianceState(frame.kind,target?1:frame.progress,target?.kind,transition);
        sculpture?.focus(optics.focus,framing[2]);sculpture?.light(rig,radiance,quality.detail);
        if(target){fusion?.light(rig,radiance,quality.detail);pair?.forEach(item=>item.light(rig,radiance,quality.detail));}
        environment.pose(frame,camera.aspect,optics.distance,optics.focus,dpr,rig,transition,framing,camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5],flight,radiance,quality.detail);
        drawnQuality=quality.name;
        const gpuMs=timing.begin(performance.now());
        let cpuMs:number|null=null;
        try{renderer.render(scene,camera);}finally{cpuMs=timing.end(performance.now());}
        const ms=gpuMs??cpuMs;
        // GPU 证据与 CPU 提交耗时不可混作同一种采样；画质变化复用上层帧队列。
        if(ms!==null&&quality.sample(ms,gpuMs!==null?'gpu':'cpu-submit')){timing.reset();wake?.();}
        if (failed) throw new Error('标识 Shader 编译失败');
        last=signature;
      }
      canvas.hidden=false;
      frame.host.dataset.brandReady='';
      frame.host.dataset.brandPhase = frame.progress.toFixed(3);
      frame.host.dataset.brandWorld = frame.kind;
      frame.host.dataset.brandQuality=drawnQuality;
      canvas.dataset.renderQuality=drawnQuality;
      canvas.dataset.renderTiming=timing.source;
      canvas.dataset.renderModels=String(cache.size);
      if(target)frame.host.dataset.brandFusion=frame.kind+'-'+target.kind;
    } catch (error) {
      console.warn('三维标识绘制失败，保留矢量标识。',error);
      dispose();
    }
  }
  const onLost = (event: Event) => {event.preventDefault(); lost=true; timing.reset();quality.reset();hide();};
  const onRestored = () => {lost=false; timing.reset();quality.reset();last=''; width=0; if (active) draw(active);else park();};
  canvas.addEventListener('webglcontextlost',onLost);
  canvas.addEventListener('webglcontextrestored',onRestored);
  function dispose() {
    if (disposed) return;
    hide(); disposed=true;active=null;wake=undefined;
    canvas.removeEventListener('webglcontextlost',onLost);
    canvas.removeEventListener('webglcontextrestored',onRestored);
    try{releaseAll([clearModel,()=>{scene.remove(environment.root);environment.dispose();},()=>timing.dispose(),()=>renderer.dispose()]);}
    catch(error){console.warn('渲染资源释放异常',error);}
    finally{canvas.remove();}
  }
  return {
    show(frame,requestFrame) {
      if (disposed) return;
      if (!frame || frame.host !== active?.host) { hide(); last=''; }
      if(!frame&&!active)return;
      active=frame;wake=frame?requestFrame:undefined;
      if (!frame) { try{park();}catch(error){console.warn('渲染挂起失败',error);dispose();}return; }
      draw(frame);
    },
    dispose,
  };
}
