import { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, ShaderMaterial, Mesh, Vector2 } from 'three';

import { horizonFragmentShader } from './shaders/horizon';
import { canDraw, canAnimate, frameDelta, adaptiveQuality } from './render-policy';
import {createGpuTiming} from './gpu-timing';

export function mountHorizon(canvas: HTMLCanvasElement): () => void {
  const host = canvas.parentElement;
  if (!host) return () => {};
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'low-power'});
  } catch {
    canvas.hidden = true;
    return () => {};
  }
  const quality=adaptiveQuality(),timing=createGpuTiming(renderer.getContext() as WebGL2RenderingContext);
  // Three.js 的 Shader 编译及链接失败可能不会抛出异常。
  // 回调仅标记失败，待当前 render 返回后再释放 GPU 资源。
  let shaderFailed = false;
  renderer.debug.checkShaderErrors = true;
  renderer.debug.onShaderError = () => { shaderFailed = true; };
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z = 1;
  const uniforms = {uSize:{value:new Vector2(1,1)},uTime:{value:0}};
  const geometry = new PlaneGeometry(2,2);
  const material = new ShaderMaterial({uniforms,vertexShader:'void main(){gl_Position=vec4(position,1.);}',fragmentShader:horizonFragmentShader,depthTest:false,depthWrite:false});
  scene.add(new Mesh(geometry,material));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, disposed = false, visible = false, lost = false, suspended = false, elapsed = 0;
  let previous: number | null = null;
  let qualityDirty=false;
  let lastWidth = 0, lastHeight = 0, lastRatio = 0;
  const state = () => ({
    disposed, contextLost: lost, inViewport: visible,
    documentHidden: document.hidden, suspended, reducedMotion: motion.matches,
  });
  function stop(){ if(frame) cancelAnimationFrame(frame); frame=0; previous=null; }
  function draw(measure=false){
    if(!canDraw(state()))return;
    try {
      const gpuMs=measure?timing.begin(performance.now()):null;
      let cpuMs:number|null=null;
      try{renderer.render(scene,camera);}finally{if(measure)cpuMs=timing.end(performance.now());}
      const ms=gpuMs??cpuMs;
      if(ms!==null&&quality.sample(ms)){timing.reset();qualityDirty=true;}
      canvas.dataset.renderTiming=timing.source;
      if(shaderFailed)throw new Error('Horizon Shader 编译或链接失败。');
      // 首次绘制或上下文恢复前始终保留静态背景。
      canvas.hidden=false;
    } catch(error) {
      console.warn('Horizon 渲染失败，保留静态背景。',error);
      dispose();
    }
  }
  function tick(now:number){
    frame=0;
    if(!canAnimate(state()))return;
    elapsed+=frameDelta(previous,now);
    previous=now;uniforms.uTime.value=elapsed;
    if(qualityDirty){qualityDirty=false;resize(false);}
    draw(true);
    if(canAnimate(state()))frame=requestAnimationFrame(tick);
  }
  function reconcile(){
    stop();quality.reset();timing.reset();
    if(!canDraw(state()))return;
    draw();
    if(canAnimate(state()))frame=requestAnimationFrame(tick);
  }
  function resize(redraw=true){
    if(disposed||lost)return;
    const w=Math.max(1,host!.clientWidth),h=Math.max(1,host!.clientHeight);
    const ratio=quality.ratio(w,h,devicePixelRatio);
    qualityDirty=false;
    // 重复的尺寸通知不应触发额外绘制，尤其在减少动态效果模式下。
    if(w===lastWidth&&h===lastHeight&&ratio===lastRatio)return;
    if(w!==lastWidth||h!==lastHeight){quality.reset();timing.reset();}
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    lastWidth=w;lastHeight=h;lastRatio=ratio;
    renderer.getDrawingBufferSize(uniforms.uSize.value);
    canvas.dataset.renderQuality=quality.name;
    if(redraw)draw();
  }
  const sizeObserver=new ResizeObserver(()=>resize());sizeObserver.observe(host);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry?.isIntersecting??false;reconcile();});intersection.observe(host);
  const contextLost=(event:Event)=>{event.preventDefault();lost=true;stop();timing.reset();quality.reset();canvas.hidden=true;};
  const contextRestored=()=>{lost=false;timing.reset();quality.reset();lastWidth=0;resize();reconcile();};
  canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextRestored);
  motion.addEventListener('change',reconcile);document.addEventListener('visibilitychange',reconcile);
  function onHide(event:PageTransitionEvent){if(event.persisted){suspended=true;stop();timing.reset();quality.reset();}else dispose();}
  function onShow(){suspended=false;resize();reconcile();}
  function dispose(){
    if(disposed)return;disposed=true;canvas.hidden=true;stop();sizeObserver.disconnect();intersection.disconnect();
    motion.removeEventListener('change',reconcile);document.removeEventListener('visibilitychange',reconcile);
    canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);
    window.removeEventListener('pagehide',onHide);window.removeEventListener('pageshow',onShow);
    timing.dispose();geometry.dispose();material.dispose();renderer.dispose();
  }
  window.addEventListener('pagehide',onHide);window.addEventListener('pageshow',onShow);
  resize();reconcile();return dispose;
}
