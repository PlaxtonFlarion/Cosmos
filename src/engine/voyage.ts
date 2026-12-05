/** 仅一个事件驱动帧队列；滚动映射与用户接管相互独立。 */
type Scene = { section: HTMLElement; draw: (progress: number) => string; segments: number };

export function voyageProgress(top: number, height: number, viewport: number) {
  if (![top, height, viewport].every(Number.isFinite) || height <= 0 || viewport <= 0) return 0;
  return Math.max(0, Math.min(1, (viewport * .82 - top) / (height + viewport * .45)));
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

export function mountVoyage(root: HTMLElement, scenes: Scene[]) {
  if (!scenes.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const life = new AbortController();
  const { signal } = life;
  let pending = 0;
  let suspended = false;
  let active = '';
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-voyage-link]'));
  const items = scenes.flatMap(scene => {
    const input = scene.section.querySelector<HTMLInputElement>('[data-voyage-progress]');
    const button = scene.section.querySelector<HTMLButtonElement>('[data-voyage-follow]');
    const control = scene.section.querySelector<HTMLElement>('[data-voyage-control]');
    const stage = scene.section.querySelector<HTMLElement>('[data-voyage-stage]');
    const percent = scene.section.querySelector<HTMLElement>('[data-voyage-percent]');
    if (!input || !button || !control || !stage || !percent) return [];
    const max = scene.segments * 100;
    let follows = !motion.matches;
    let last = -1;
    let current = input.valueAsNumber / max;
    const visual = scene.section.querySelector<HTMLElement>('[data-voyage-visual]');
    let gesture: { id: number; x: number; y: number; width: number; initial: number; dragging: boolean } | undefined;
    let dragTarget: number | undefined;
    let hover: { x: number; y: number } | null | undefined;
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
    };
    const syncButton = () => {
      button.setAttribute('aria-pressed', String(follows));
      button.disabled = motion.matches;
      input.step = motion.matches ? '100' : '1';
    };
    const takeOver = () => { follows = false; syncButton(); };
    input.addEventListener('input', () => { dragTarget = undefined; takeOver(); render(input.valueAsNumber / max); }, { signal });
    visual?.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || motion.matches) return;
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
        gesture.dragging = true;
        takeOver();
        visual.setPointerCapture(event.pointerId);
        visual.dataset.dragging = '';
      }
      dragTarget = dragProgress(gesture.initial, dx, gesture.width);
      schedule();
    }, { signal });
    const endDrag = (event: PointerEvent) => {
      if (gesture?.id !== event.pointerId) return;
      if (gesture.dragging && event.type === 'pointerup') dragTarget = dragProgress(gesture.initial, event.clientX - gesture.x, gesture.width);
      if (dragTarget !== undefined) { render(dragTarget); dragTarget = undefined; }
      gesture = undefined;
      if (visual) delete visual.dataset.dragging;
    };
    visual?.addEventListener('pointerup', endDrag, { signal });
    visual?.addEventListener('pointercancel', endDrag, { signal });
    visual?.addEventListener('lostpointercapture', endDrag, { signal });
    visual?.addEventListener('pointerleave', event => {
      hover = null;
      schedule();
      if (!gesture?.dragging) endDrag(event);
    }, { signal });
    button.addEventListener('click', () => { dragTarget = undefined; follows = !follows; syncButton(); schedule(); }, { signal });
    const syncMotion = () => {
      follows = !motion.matches;
      dragTarget = undefined;
      gesture = undefined;
      hover = null;
      if (visual) delete visual.dataset.dragging;
      syncButton();
      if (motion.matches) render(Math.round(input.valueAsNumber / 100) / scene.segments);
      schedule();
    };
    motion.addEventListener('change', syncMotion, { signal });
    syncButton();
    render(input.valueAsNumber / max);
    control.hidden = false;
    return [{ section: scene.section, follows: () => follows, render,
      pointerBounds: () => hover && visual ? visual.getBoundingClientRect() : null,
      flushPointer: (bounds: DOMRect | null) => {
        if (hover === undefined || !visual) return;
        const x = hover && bounds ? pointerAxis(hover.x, bounds.left, bounds.width) : 0;
        const y = hover && bounds ? pointerAxis(hover.y, bounds.top, bounds.height) : 0;
        visual.style.setProperty('--mark-x', x.toFixed(3));
        visual.style.setProperty('--mark-y', y.toFixed(3));
        hover = undefined;
      }, flushDrag: () => {
      if (dragTarget === undefined) return;
      render(dragTarget);
      dragTarget = undefined;
    } }];
  });

  function frame() {
    pending = 0;
    if (suspended || document.hidden || signal.aborted) return;
    const height = window.innerHeight;
    // 先批量读取布局，再更新属性，避免滚动帧内交错读写导致同步重排。
    const positions = items.map(item => ({ item, rect: item.section.getBoundingClientRect(), bounds: item.pointerBounds() }));
    let nearest = '';
    let distance = Infinity;
    for (const { item, rect, bounds } of positions) {
      item.flushPointer(bounds);
      if (rect.bottom <= 0 || rect.top >= height) continue;
      const d = Math.abs(rect.top + rect.height / 2 - height / 2);
      if (d < distance) { distance = d; nearest = item.section.dataset.voyageChapter ?? ''; }
      item.flushDrag();
      if (item.follows() && !motion.matches) item.render(voyageProgress(rect.top, rect.height, height));
    }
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
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); else schedule(); }, { signal });
  window.addEventListener('pagehide', event => {
    suspended = true; cancel();
    if (!event.persisted) life.abort();
  }, { signal });
  window.addEventListener('pageshow', event => { if (event.persisted) { suspended = false; schedule(); } }, { signal });
  schedule();
}
