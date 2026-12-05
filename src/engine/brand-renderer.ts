import { WebGLRenderer, Scene, PerspectiveCamera } from 'three';
import { createBrandEnvironment } from './brand-environment';
import { createBrandCache } from './brand-cache';
import { createSculpture, type Sculpture } from './brand-sculptures';
import { pixelRatio } from './render-policy';
import type { BrandFrame, BrandRenderer } from './brand-stage';

/** 六个标识共享一张透明画布和一个 WebGL 上下文；当前与最近一个雕塑共用有限缓存。 */
export function createBrandRenderer(): BrandRenderer {
  const canvas = document.createElement('canvas');
  canvas.className = 'brand-webgl';
  canvas.setAttribute('aria-hidden','true');
  canvas.hidden = true;
  const renderer = new WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'low-power' });
  renderer.setClearColor(0x000000,0);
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
  // 六章独立镜头焦距；通过等效距离补偿，避免展厅或宽幅构图裁掉标识。
  const lenses = {orbit:36,light:30,time:39,space:37,mind:29,connection:40} as const;
  const camera = new PerspectiveCamera(34,1,.1,30);
  camera.position.set(0,0,5.8);
  let sculpture: Sculpture | undefined;
  let active: BrandFrame | null = null;
  let model = '';
  let last = '';
  let width = 0, height = 0, ratio = 0;
  let lost = false, disposed = false;
  function hide() {
    if (active) { delete active.host.dataset.brandReady; delete active.host.dataset.brandPhase; delete active.host.dataset.brandWorld; }
    canvas.hidden = true;
  }
  function detachModel() {
    if (sculpture) scene.remove(sculpture.root);
    sculpture = undefined;
    model = '';
  }
  function clearModel() { detachModel(); cache.clear(); }
  function draw(frame: BrandFrame) {
    if (lost || failed || disposed) return;
    try {
      const key = frame.kind + ':' + frame.color;
      if (model !== key) {
        detachModel();
        sculpture = cache.get(key);
        scene.add(sculpture.root);
        model = key;
      }
      if (canvas.parentElement !== frame.host) frame.host.append(canvas);
      const w = Math.max(1,Math.round(frame.width)), h = Math.max(1,Math.round(frame.height));
      const dpr = Math.min(1.5,pixelRatio(w,h,devicePixelRatio));
      if (w !== width || h !== height || dpr !== ratio) {
        renderer.setPixelRatio(dpr);
        renderer.setSize(w,h,false);
        camera.aspect = w/h;
        // 横屏保持标识高度，窄屏按短边取景，避免模型被裁切。
        camera.updateProjectionMatrix();
        width=w; height=h; ratio=dpr;
      }
      const signature = [key,w,h,dpr,frame.progress,frame.x,frame.y,frame.inspection?.yaw,frame.inspection?.pitch,frame.inspection?.zoom].join(':');
      if (signature !== last) {
        const shot = sculpture?.pose(frame.progress,frame.x,frame.y,dpr,frame.inspection);
        const lens=lenses[frame.kind];
        if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix();}
        if (shot) camera.position.z = shot.distance * Math.tan(17*Math.PI/180) / Math.tan(lens*Math.PI/360) / Math.min(1,camera.aspect);
        // 宽银幕略微偏左留出辅助场景的负空间；展厅自由观察仍以中心为基准。
        const offset=!frame.inspection&&camera.aspect>1.7?Math.min(1.6,(camera.aspect-1.7)*2):0;
        if(camera.filmOffset!==offset){camera.filmOffset=offset;camera.updateProjectionMatrix();}
        const zoom=frame.inspection?.zoom??1;
        if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
        sculpture?.focus(camera.position.z);
        environment.pose(frame,camera.aspect,camera.position.z,dpr);
        renderer.render(scene,camera);
        if (failed) throw new Error('标识 Shader 编译失败');
        last=signature;
      }
      canvas.hidden=false;
      frame.host.dataset.brandReady='';
      frame.host.dataset.brandPhase = frame.progress.toFixed(3);
      frame.host.dataset.brandWorld = frame.kind;
    } catch (error) {
      console.warn('三维标识绘制失败，保留矢量标识。',error);
      dispose();
    }
  }
  const onLost = (event: Event) => {event.preventDefault(); lost=true; hide();};
  const onRestored = () => {lost=false; last=''; width=0; if (active) draw(active);};
  canvas.addEventListener('webglcontextlost',onLost);
  canvas.addEventListener('webglcontextrestored',onRestored);
  function dispose() {
    if (disposed) return;
    hide(); disposed=true;
    clearModel();
    scene.remove(environment.root);
    environment.dispose();
    canvas.removeEventListener('webglcontextlost',onLost);
    canvas.removeEventListener('webglcontextrestored',onRestored);
    renderer.dispose();
    canvas.remove();
    active=null;
  }
  return {
    show(frame) {
      if (disposed) return;
      if (!frame || frame.host !== active?.host) { hide(); last=''; }
      active=frame;
      if (!frame) { clearModel(); return; }
      draw(frame);
    },
    dispose,
  };
}
