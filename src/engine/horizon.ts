import { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, ShaderMaterial, Mesh, Vector2, Vector3, Vector4 } from 'three';

import { horizonFragmentShader } from './shaders/horizon';
import { horizonConstellationAt, horizonEventAt, horizonTravelAt } from './horizon-constellation';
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
  const uniforms = {uSize:{value:new Vector2(1,1)},uTime:{value:0},uTravel:{value:[new Vector4(),new Vector4(),new Vector4()]},uLook:{value:new Vector2()},uReveal:{value:0},uFocus:{value:0},uDetail:{value:quality.detail},uTrace:{value:new Vector3()},uLens:{value:1},uSignature:{value:1},uAtmosphere:{value:1},uEvent:{value:new Vector3()}};
  const geometry = new PlaneGeometry(2,2);
  const material = new ShaderMaterial({uniforms,vertexShader:'void main(){gl_Position=vec4(position,1.);}',fragmentShader:horizonFragmentShader,depthTest:false,depthWrite:false});
  scene.add(new Mesh(geometry,material));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, disposed = false, visible = false, lost = false, suspended = false, elapsed = 0;
  let previous: number | null = null;
  // 渐显仅在首次观测时推进；挂起不累计时间，减少动效直接到达完整画面。
  const revealDuration=5;
  function advanceReveal(dt:number){uniforms.uReveal.value=Math.min(revealDuration,uniforms.uReveal.value+dt);}
  const target = new Vector2();
  // 画布不接收事件；观察输入只来自首屏，绝不阻止滚动或链接操作。
  const look = uniforms.uLook.value;
  let focusTarget=0, inputPending=false, inputX=0, inputY=0;
  function resetLook(){inputPending=false;target.set(0,0);focusTarget=0;}
  function clearLook(){resetLook();look.set(0,0);uniforms.uFocus.value=0;}
  function observe(event: PointerEvent){
    if(!event.isPrimary||!canAnimate(state()))return;
    // 高频输入只覆盖最新样本；不在事件分发路径读取布局。
    inputX=event.clientX;inputY=event.clientY;inputPending=true;
  }
  function consumeLook(){
    if(!inputPending)return;
    inputPending=false;
    const rect=host!.getBoundingClientRect();
    if(!rect.width||!rect.height){resetLook();return;}
    focusTarget=1;
    target.set(Math.max(-1,Math.min(1,2*(inputX-rect.left)/rect.width-1)),
      Math.max(-1,Math.min(1,1-2*(inputY-rect.top)/rect.height)));
  }
  function release(event: PointerEvent){if(event.isPrimary&&(event.pointerType!=='mouse'||event.type==='pointercancel'))resetLook();}
  let qualityDirty=false;
  let lastWidth = 0, lastHeight = 0, lastRatio = 0;
  const state = () => ({
    disposed, contextLost: lost, inViewport: visible,
    documentHidden: document.hidden, suspended, reducedMotion: motion.matches,
  });
  function stop(){ if(frame) cancelAnimationFrame(frame); frame=0; previous=null; }
  function draw(measure=false){
    if(!canDraw(state()))return;
    for(let i=0;i<3;i++)uniforms.uTravel.value[i].set(...horizonTravelAt(elapsed,i));
    uniforms.uTrace.value.set(...horizonConstellationAt(elapsed,motion.matches));
    uniforms.uEvent.value.set(...horizonEventAt(elapsed,motion.matches));
    // 减少动效保留静态折射构图，不引入新的时间源。
    uniforms.uLens.value=motion.matches?.65:1;
    // 减少动效时保留星域身份，但收敛附加光学表现。
    uniforms.uSignature.value=motion.matches?.75:1;
    try {
      const gpuMs=measure?timing.begin(performance.now()):null;
      let cpuMs:number|null=null;
      try{renderer.render(scene,camera);}finally{if(measure)cpuMs=timing.end(performance.now());}
      const ms=gpuMs??cpuMs;
      if(ms!==null&&quality.sample(ms,gpuMs!==null?'gpu':'cpu-submit')){timing.reset();qualityDirty=true;}
      if(canvas.dataset.renderTiming!==timing.source)canvas.dataset.renderTiming=timing.source;
      if(shaderFailed)throw new Error('Horizon Shader 编译或链接失败。');
      // 首次绘制或上下文恢复前始终保留静态背景。
      // 只交叉淡入背景画布，正文与静态地平线始终可用。
      const fade=Math.min(1,uniforms.uReveal.value/.8);
      const opacity=String(fade*fade*(3-2*fade));
      if(canvas.style.opacity!==opacity)canvas.style.opacity=opacity;
      if(canvas.hidden)canvas.hidden=false;
    } catch(error) {
      console.warn('Horizon 渲染失败，保留静态背景。',error);
      dispose();
    }
  }
  function tick(now:number){
    frame=0;
    const current=state();
    if(!canAnimate(current)){
      // 媒体查询可能先于 change 事件被下一帧观察到；不能只退出而遗留动态画面。
      if(canDraw(current)&&current.reducedMotion)reconcile();
      return;
    }
    const dt=frameDelta(previous,now);
    elapsed+=dt;
    advanceReveal(dt);
    previous=now;uniforms.uTime.value=elapsed;
    // 指数阻尼不依赖刷新率；直接跟踪最新输入，不建立缓动队列。
    consumeLook();
    const response=1-Math.exp(-18*dt);
    look.lerp(target,response);
    uniforms.uFocus.value+=(focusTarget-uniforms.uFocus.value)*(1-Math.exp(-9*dt));
    // 画质改变仅影响附加光学细节，连续收束而非切换构图。
    uniforms.uDetail.value+=(quality.detail-uniforms.uDetail.value)*(1-Math.exp(-5*dt));
    if(qualityDirty){qualityDirty=false;resize(false);}
    draw(true);
    const next=state();
    if(canAnimate(next))frame=requestAnimationFrame(tick);
    else if(canDraw(next)&&next.reducedMotion)reconcile();
  }
  function reconcile(){
    stop();quality.reset();timing.reset();
    if(!canAnimate(state())){clearLook();uniforms.uDetail.value=quality.detail;}
    if(motion.matches)uniforms.uReveal.value=revealDuration;
    if(!canDraw(state()))return;
    // 恢复时只按当前尺寸分配一次缓冲区，再补画并启动活动帧。
    resize(false);
    draw();
    if(canAnimate(state()))frame=requestAnimationFrame(tick);
  }
  function resize(redraw=true){
    // 离屏、挂起或后台时无需重建绘制缓冲区，恢复后使用最新尺寸。
    if(!canDraw(state()))return;
    const w=Math.max(1,host!.clientWidth),h=Math.max(1,host!.clientHeight);
    const ratio=quality.ratio(w,h,devicePixelRatio);
    qualityDirty=false;
    // 重复的尺寸通知不应触发额外绘制，尤其在减少动态效果模式下。
    if(w===lastWidth&&h===lastHeight&&ratio===lastRatio)return;
    if(w!==lastWidth||h!==lastHeight){quality.reset();timing.reset();}
    renderer.setDrawingBufferSize(w,h,ratio);
    lastWidth=w;lastHeight=h;lastRatio=ratio;
    renderer.getDrawingBufferSize(uniforms.uSize.value);
    canvas.dataset.renderQuality=quality.name;
    // 活跃帧队列已有绘制职责；静态模式或尚未排帧时立即补画。
    if(redraw&&(!canAnimate(state())||!frame))draw();
  }
  const sizeObserver=new ResizeObserver(()=>resize());sizeObserver.observe(host);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry?.isIntersecting??false;reconcile();});intersection.observe(host);
  const contextLost=(event:Event)=>{event.preventDefault();lost=true;clearLook();stop();timing.reset();quality.reset();canvas.hidden=true;};
  const contextRestored=()=>{lost=false;lastWidth=0;reconcile();};
  canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextRestored);
  motion.addEventListener('change',reconcile);document.addEventListener('visibilitychange',reconcile);
  host.addEventListener('pointermove',observe,{passive:true});
  host.addEventListener('pointerleave',resetLook);
  host.addEventListener('pointercancel',release);
  host.addEventListener('pointerup',release);
  window.addEventListener('blur',resetLook);
  function onHide(event:PageTransitionEvent){if(event.persisted){suspended=true;clearLook();stop();timing.reset();quality.reset();}else dispose();}
  function onShow(){suspended=false;reconcile();}
  function dispose(){
    if(disposed)return;disposed=true;canvas.hidden=true;clearLook();stop();sizeObserver.disconnect();intersection.disconnect();
    motion.removeEventListener('change',reconcile);document.removeEventListener('visibilitychange',reconcile);
    canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);
    window.removeEventListener('pagehide',onHide);window.removeEventListener('pageshow',onShow);
    host!.removeEventListener('pointermove',observe);host!.removeEventListener('pointerleave',resetLook);
    host!.removeEventListener('pointercancel',release);host!.removeEventListener('pointerup',release);
    window.removeEventListener('blur',resetLook);
    timing.dispose();geometry.dispose();material.dispose();renderer.dispose();
  }
  window.addEventListener('pagehide',onHide);window.addEventListener('pageshow',onShow);
  reconcile();return dispose;
}
