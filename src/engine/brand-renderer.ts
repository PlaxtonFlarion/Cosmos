import { WebGLRenderer, Scene, PerspectiveCamera } from 'three';
import { createSculpture, type Sculpture } from './brand-sculptures';
import { pixelRatio } from './render-policy';
import type { BrandFrame, BrandRenderer } from './brand-stage';

/** 六个标识共享一张透明画布和一个 WebGL 上下文；仅当前目标持有网格。 */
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
  const camera = new PerspectiveCamera(34,1,.1,30);
  camera.position.set(0,0,5.8);
  let sculpture: Sculpture | undefined;
  let active: BrandFrame | null = null;
  let model = '';
  let last = '';
  let width = 0, height = 0, ratio = 0;
  let lost = false, disposed = false;
  function hide() {
    if (active) { delete active.host.dataset.brandReady; delete active.host.dataset.brandPhase; }
    canvas.hidden = true;
  }
  function clearModel() {
    if (!sculpture) return;
    scene.remove(sculpture.root);
    sculpture.dispose();
    sculpture = undefined;
    model = '';
  }
  function draw(frame: BrandFrame) {
    if (lost || failed || disposed) return;
    try {
      const key = frame.kind + ':' + frame.color;
      if (model !== key) {
        clearModel();
        sculpture = createSculpture(frame.kind,frame.color);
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
      const signature = [key,w,h,dpr,frame.progress,frame.x,frame.y].join(':');
      if (signature !== last) {
        const shot = sculpture?.pose(frame.progress,frame.x,frame.y,dpr);
        if (shot) camera.position.z = shot.distance / Math.min(1,camera.aspect);
        renderer.render(scene,camera);
        if (failed) throw new Error('标识 Shader 编译失败');
        last=signature;
      }
      canvas.hidden=false;
      frame.host.dataset.brandReady='';
      frame.host.dataset.brandPhase = frame.progress.toFixed(3);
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
