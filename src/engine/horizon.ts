import { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, ShaderMaterial, Mesh, Vector2 } from 'three';

import { horizonFragmentShader } from './shaders/horizon';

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
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z = 1;
  const uniforms = {uSize:{value:new Vector2(1,1)},uTime:{value:0}};
  const geometry = new PlaneGeometry(2,2);
  const material = new ShaderMaterial({uniforms,vertexShader:'void main(){gl_Position=vec4(position,1.);}',fragmentShader:horizonFragmentShader,depthTest:false,depthWrite:false});
  scene.add(new Mesh(geometry,material));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, disposed = false, visible = true, lost = false, elapsed = 0, previous = 0;
  function stop(){ if(frame) cancelAnimationFrame(frame); frame=0; previous=0; }
  function draw(){ if(!disposed&&!lost) renderer.render(scene,camera); }
  function tick(now:number){
    frame=0;
    if(disposed||lost||motion.matches||document.hidden||!visible)return;
    if(previous) elapsed+=Math.min((now-previous)/1000,.05);
    previous=now;uniforms.uTime.value=elapsed;draw();frame=requestAnimationFrame(tick);
  }
  function reconcile(){
    stop();
    if(disposed||lost||document.hidden||!visible)return;
    draw();
    if(!motion.matches)frame=requestAnimationFrame(tick);
  }
  function resize(){
    if(disposed||lost)return;
    const w=Math.max(1,host!.clientWidth),h=Math.max(1,host!.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5,Math.sqrt(2_000_000/(w*h))));
    renderer.setSize(w,h,false);
    renderer.getDrawingBufferSize(uniforms.uSize.value);draw();
  }
  const sizeObserver=new ResizeObserver(resize);sizeObserver.observe(host);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry?.isIntersecting??false;reconcile();});intersection.observe(host);
  const contextLost=(event:Event)=>{event.preventDefault();lost=true;stop();canvas.hidden=true;};
  const contextRestored=()=>{lost=false;canvas.hidden=false;resize();reconcile();};
  canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextRestored);
  motion.addEventListener('change',reconcile);document.addEventListener('visibilitychange',reconcile);
  function onHide(event:PageTransitionEvent){if(event.persisted)stop();else dispose();}
  function dispose(){
    if(disposed)return;disposed=true;stop();sizeObserver.disconnect();intersection.disconnect();
    motion.removeEventListener('change',reconcile);document.removeEventListener('visibilitychange',reconcile);
    canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);
    window.removeEventListener('pagehide',onHide);window.removeEventListener('pageshow',reconcile);
    geometry.dispose();material.dispose();renderer.dispose();
  }
  window.addEventListener('pagehide',onHide);window.addEventListener('pageshow',reconcile);
  resize();reconcile();return dispose;
}
