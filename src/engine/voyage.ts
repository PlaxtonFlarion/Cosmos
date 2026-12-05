import { mountBrandGallery } from './brand-gallery.ts';
import { brandAct } from './brand-timeline.ts';
import {createVoyageDirector} from './voyage-director.ts';
import { continuumFrame,continuumProgress,isContinuumId } from './voyage-continuum.ts';
import { isBrandKind, type BrandFrame, type BrandRenderer } from './brand-stage.ts';

/** 仅一个事件驱动帧队列；滚动映射与用户接管相互独立。 */
type Scene = { section: HTMLElement; draw: (progress: number) => string; segments: number };

export function voyageProgress(top: number, height: number, viewport: number) {
  if (![top, height, viewport].every(Number.isFinite) || height <= 0 || viewport <= 0) return 0;
  return Math.max(0, Math.min(1, (viewport * .82 - top) / (height + viewport * .45)));
}

/** 匹配剪辑直接映射进入、居中与离开；不受场景手动进度影响。 */
export function cutProgress(top:number,height:number,viewport:number){
  return voyageProgress(top,height,viewport);
}

/** 横向手势接管进度，纵向手势交给浏览器原生滚动。 */
export function horizontalScrub(dx: number, dy: number) {
  return Math.abs(dx) >= 6 && Math.abs(dx) > Math.abs(dy) * 1.3;
}
export function dragProgress(initial: number, dx: number, width: number) {
  if (![initial, dx, width].every(Number.isFinite) || width <= 0) return initial;
  return Math.max(0, Math.min(1, initial + dx / width));
}

/** 视差为纯位置映射，不改变叙事进度，不做追赶插值。 */
export function pointerAxis(value: number, start: number, size: number) {
  if (![value, start, size].every(Number.isFinite) || size <= 0) return 0;
  return Math.max(-1, Math.min(1, ((value - start) / size - .5) * 2));
}

export function mountVoyage(root: HTMLElement, scenes: Scene[], brand?: BrandRenderer) {
  if (!scenes.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const life = new AbortController();
  const { signal } = life;
  let pending = 0;
  let suspended = false;
  let active = '';
  const director=createVoyageDirector();
  const cuts = Array.from(root.querySelectorAll<HTMLElement>('[data-voyage-cut]')).flatMap(node=>{
    const id=node.dataset.voyageCut;
    const paths=Array.from(node.querySelectorAll<SVGPathElement>('[data-continuum-path]'));
    const trails=Array.from(node.querySelectorAll<SVGPathElement>('[data-continuum-trail]'));
    if(!isContinuumId(id)||paths.length!==4||trails.length!==4)return [];
    let previous=-1;
    function render(raw:number){
      const phase=Math.round(raw*1000)/1000;
      if(phase===previous)return;
      previous=phase;
      const frame=continuumFrame(id as import('./voyage-continuum.ts').ContinuumId,phase);
      paths.forEach((path,i)=>{path.setAttribute('d',frame.paths[i]);trails[i].setAttribute('d',frame.paths[i]);});
      node.style.setProperty('--cut',frame.mix.toFixed(3));
      node.style.setProperty('--cut-pulse',frame.pulse.toFixed(3));
      node.style.setProperty('--cut-travel',String(-frame.travel));
      node.dataset.continuumPhase=phase.toFixed(3);
      node.dataset.continuumReady='';
    }
    return [{node,render,reset(){previous=-1;delete node.dataset.continuumReady;delete node.dataset.continuumPhase;node.style.removeProperty('--cut');node.style.removeProperty('--cut-pulse');node.style.removeProperty('--cut-travel');}}];
  });
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-voyage-link]'));
  const items = scenes.flatMap(scene => {
    const input = scene.section.querySelector<HTMLInputElement>('[data-voyage-progress]');
    const button = scene.section.querySelector<HTMLButtonElement>('[data-voyage-follow]');
    const control = scene.section.querySelector<HTMLElement>('[data-voyage-control]');
    const play = scene.section.querySelector<HTMLButtonElement>('[data-voyage-play]');
    const stage = scene.section.querySelector<HTMLElement>('[data-voyage-stage]');
    const percent = scene.section.querySelector<HTMLElement>('[data-voyage-percent]');
    if (!input || !button || !control || !stage || !percent) return [];
    const max = scene.segments * 100;
    let follows = true;
    const id=scene.section.id;
    const playing=()=>director.owns(id);
    let last = -1;
    let current = input.valueAsNumber / max;
    const visual = scene.section.querySelector<HTMLElement>('[data-voyage-visual]');
    let gesture: { id: number; x: number; y: number; width: number; initial: number; dragging: boolean } | undefined;
    let dragTarget: number | undefined;
    let inputTarget: number | undefined;
    const film = Array.from(scene.section.querySelectorAll<HTMLElement>('[data-film-cue]'));
    let lastAct = -1;
    const checkpoints = Array.from(scene.section.querySelectorAll<HTMLButtonElement>('[data-voyage-seek]'));
    let hover: { x: number; y: number } | null | undefined;
    let lookX = 0, lookY = 0;
    const mark = scene.section.querySelector<HTMLElement>('[data-brand-view]');
    const kind = mark?.dataset.brandView;
    const color = mark?.dataset.brandColor ?? '#d6e2f8';
    const render = (raw: number) => {
      const progress = Math.max(0, Math.min(1, raw));
      const frameValue = Math.round(progress * 1200);
      const normalized = frameValue / 1200;
      current = normalized;
      const value = Math.round(normalized * max);
      if (last === frameValue) return;
      last = frameValue;
      const title = scene.draw(normalized);
      const label = Math.round(normalized * 100) + '%';
      if (input.value !== String(value)) input.value = String(value);
      const aria = title + ' · ' + label;
      if (input.getAttribute('aria-valuetext') !== aria) input.setAttribute('aria-valuetext', aria);
      if (stage.textContent !== title) stage.textContent = title;
      if (percent.textContent !== label) percent.textContent = label;
      scene.section.style.setProperty('--voyage-progress', String(normalized));
      const act=brandAct(normalized);
      if(act!==lastAct){
        lastAct=act;
        film.forEach((cue,index)=>{cue.hidden=index!==act;});
      }
      for (const checkpoint of checkpoints) {
        const selected = Number(checkpoint.dataset.voyageSeek) === Math.round(normalized * scene.segments);
        if (checkpoint.getAttribute('aria-pressed') !== String(selected)) checkpoint.setAttribute('aria-pressed',String(selected));
      }
    };
    const syncButton = () => {
      button.setAttribute('aria-pressed', String(follows&&!motion.matches));
      button.disabled = motion.matches;
      input.step = motion.matches ? '100' : '1';
      if (play) {
        play.disabled = motion.matches;
        play.setAttribute('aria-pressed', String(playing()));
        play.textContent = playing() ? '暂停演绎' : '自动演绎';
      }
    };
    const stop=()=>{if(director.pause(id))syncButton();};
    const takeOver = () => { follows = false; stop(); syncButton(); };
    const cancelGesture=()=>{const id=gesture?.id;gesture=undefined;dragTarget=undefined;if(visual){delete visual.dataset.dragging;if(id!==undefined&&visual.hasPointerCapture(id))visual.releasePointerCapture(id);}};
    const seek = (progress: number) => {
      cancelGesture(); takeOver(); inputTarget = progress; schedule();
    };
    input.addEventListener('input', () => seek(input.valueAsNumber / max), { signal });
    for (const checkpoint of checkpoints) checkpoint.addEventListener('click', () => seek(Number(checkpoint.dataset.voyageSeek) / scene.segments), { signal });
    visual?.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || motion.matches) return;
      if (inputTarget !== undefined) { render(inputTarget); inputTarget = undefined; }
      if(dragTarget!==undefined){render(dragTarget);dragTarget=undefined;}
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, width: visual.clientWidth, initial: current, dragging: false };
    }, { signal });
    visual?.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && !motion.matches) {
        hover = { x: event.clientX, y: event.clientY };
        schedule();
      }
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.dragging) {
        if (!horizontalScrub(dx, dy)) return;
        // 接管发生在阈值越过时，以当前画面为基准，避免演绎或滚动造成回跳。
        gesture.initial=current;
        // 阈值内的位移不改变画面，越界部分立即跟手。
        gesture.x+=Math.sign(dx)*6;
        gesture.dragging = true;
        try{visual.setPointerCapture(event.pointerId);}catch{cancelGesture();return;}
        takeOver();
        visual.dataset.dragging = '';
      }
      dragTarget = dragProgress(gesture.initial, event.clientX-gesture.x, gesture.width);
      schedule();
    }, { signal });
    const endDrag = (event: PointerEvent) => {
      if (gesture?.id !== event.pointerId) return;
      if (gesture.dragging && event.type === 'pointerup') dragTarget = dragProgress(gesture.initial, event.clientX - gesture.x, gesture.width);
      // 最后一帧也走原队列，避免事件回调中重复渲染；取消事件保留已采样位置。
      gesture = undefined;
      if (visual) delete visual.dataset.dragging;
      schedule();
    };
    visual?.addEventListener('pointerup', endDrag, { signal });
    visual?.addEventListener('pointercancel', endDrag, { signal });
    visual?.addEventListener('lostpointercapture', endDrag, { signal });
    visual?.addEventListener('pointerleave', event => {
      hover = null;
      schedule();
      if (!gesture?.dragging) endDrag(event);
    }, { signal });
    button.addEventListener('click', () => { cancelGesture(); inputTarget = undefined; stop(); follows = !follows; syncButton(); schedule(); }, { signal });
    play?.addEventListener('click', () => {
      if (motion.matches) return;
      if (inputTarget !== undefined) { render(inputTarget); inputTarget = undefined; }
      if(dragTarget!==undefined)render(dragTarget);
      cancelGesture();
      follows = false;
      if(playing())stop();
      else if(isBrandKind(kind)){
        render(director.start(id,kind,current));
        visual?.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      items.forEach(item=>item.syncButton());schedule();
    }, { signal });
    const syncMotion = () => {
      // 优先保存尚未绘制的手动输入；减少动效不改变控制权。
      const target=inputTarget??dragTarget??current;
      stop();
      cancelGesture();
      inputTarget = undefined;
      hover = null;
      if (visual) delete visual.dataset.dragging;
      syncButton();
      render(motion.matches?Math.round(target*scene.segments)/scene.segments:target);
      schedule();
    };
    motion.addEventListener('change', syncMotion, { signal });
    window.addEventListener('blur',()=>{stop();cancelGesture();hover=null;schedule();},{signal});
    syncButton();
    render(input.valueAsNumber / max);
    control.hidden = false;
    return [{ section: scene.section, follows: () => follows, render,playing,syncButton,stop,
      pause: () => { cancelGesture();stop(); },
      tick: (now: number) => {
        if(motion.matches)return false;
        const progress=director.tick(id,now);
        if(progress===null)return false;
        render(progress);
        if(!playing())syncButton();
        return playing();
      },
      pointerBounds: () => hover && visual ? visual.getBoundingClientRect() : null,
      markBounds: () => mark?.getBoundingClientRect() ?? null,
      brandFrame: (bounds: DOMRect): BrandFrame | null => mark && isBrandKind(kind) ? { host: mark, kind, color, width: bounds.width, height: bounds.height, progress: current, x: lookX, y: lookY } : null,
      flushPointer: (bounds: DOMRect | null) => {
        if (hover === undefined || !visual) return;
        const x = hover && bounds ? pointerAxis(hover.x, bounds.left, bounds.width) : 0;
        const y = hover && bounds ? pointerAxis(hover.y, bounds.top, bounds.height) : 0;
        lookX = x; lookY = y;
        visual.style.setProperty('--mark-x', x.toFixed(3));
        visual.style.setProperty('--mark-y', y.toFixed(3));
        hover = undefined;
      }, flushDrag: () => {
      if (inputTarget !== undefined) { render(inputTarget); inputTarget = undefined; }
      if (dragTarget === undefined) return;
      render(dragTarget);
      dragTarget = undefined;
    } }];
  });

  const gallery=mountBrandGallery(root,schedule,signal,motion);
  function frame(now: number) {
    pending = 0;
    if (suspended || document.hidden || signal.aborted) return;
    if(gallery?.open){
      items.forEach(item=>item.pause());
      brand?.show(gallery.frame(now),schedule);
      return;
    }
    const height = window.innerHeight;
    // 先批量读取布局，再更新属性，避免滚动帧内交错读写导致同步重排。
    const positions = items.map(item => ({ item, rect: item.section.getBoundingClientRect(), bounds: item.pointerBounds(), mark: item.markBounds() }));
    const cutsInView=cuts.map(cut=>({cut,rect:cut.node.getBoundingClientRect()}));
    for(const {cut,rect} of cutsInView){
      if(motion.matches){if(cut.node.hasAttribute('data-continuum-ready'))cut.reset();continue;}
      if(rect.bottom<=0||rect.top>=height)continue;
      cut.render(continuumProgress(rect.top,rect.height,height));
    }
    let nearest = '';
    let distance = Infinity;
    let best = 0;
    let nextBrand: BrandFrame | null = null;
    let animating = false;
    let directed=false;
    for (const { item, rect, bounds, mark } of positions) {
      item.flushPointer(bounds);
      item.flushDrag();
      if (rect.bottom <= 0 || rect.top >= height) { item.pause(); continue; }
      const d = Math.abs(rect.top + rect.height / 2 - height / 2);
      if (d < distance) { distance = d; nearest = item.section.dataset.voyageChapter ?? ''; }
      const markVisible = !!mark && mark.bottom > 0 && mark.top < height;
      if (markVisible) animating = item.tick(now) || animating;
      else item.stop();
      if (item.follows() && !motion.matches) item.render(voyageProgress(mark?.top ?? rect.top, mark?.height ?? rect.height, height));
      if (!motion.matches && mark && mark.width > 0 && mark.height > 0) {
        const visible = Math.max(0, Math.min(height, mark.bottom) - Math.max(0, mark.top));
        if(item.playing()&&visible>0){directed=true;best=visible;nextBrand=item.brandFrame(mark);}
        else if (!directed&&visible > best) { best = visible; nextBrand = item.brandFrame(mark); }
      }
    }
    if(!motion.matches&&!directed)for(const {cut,rect} of cutsInView){
      const node=cut.node,kind=node.dataset.fusionFrom,to=node.dataset.fusionTo;
      const visible=Math.max(0,Math.min(height,rect.bottom)-Math.max(0,rect.top));
      if(visible<=best||rect.width<=0||!isBrandKind(kind)||!isBrandKind(to))continue;
      best=visible;
      nextBrand={host:node,kind,color:node.dataset.fusionColor??'#d6e2f8',width:rect.width,height:rect.height,progress:continuumProgress(rect.top,rect.height,height),x:0,y:0,fusion:{kind:to,color:node.dataset.fusionTarget??'#d6e2f8'}};
    }
    brand?.show(nextBrand,schedule);
    if (animating) schedule();
    if (nearest !== active) {
      active = nearest;
      for (const link of links) {
        if (link.dataset.voyageLink === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
  }
  function schedule() {
    if (!pending && !suspended && !document.hidden && !signal.aborted) pending = requestAnimationFrame(frame);
  }
  function cancel() { if (pending) cancelAnimationFrame(pending); pending = 0; }
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { passive: true, signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancel(); gallery?.suspend(); items.forEach(item => item.pause()); brand?.show(null); } else schedule(); }, { signal });
  window.addEventListener('pagehide', event => {
    suspended = true; cancel(); gallery?.suspend(); items.forEach(item => item.pause()); brand?.show(null);
    if (!event.persisted) { life.abort(); brand?.dispose(); }
  }, { signal });
  window.addEventListener('pageshow', event => { if (event.persisted) { suspended = false; schedule(); } }, { signal });
  schedule();
}
