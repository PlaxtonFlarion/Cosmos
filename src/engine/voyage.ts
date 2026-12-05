/** 仅一个事件驱动帧队列；滚动映射与用户接管相互独立。 */
type Scene = { section: HTMLElement; draw: (progress: number) => string; segments: number };

export function voyageProgress(top: number, height: number, viewport: number) {
  if (![top, height, viewport].every(Number.isFinite) || height <= 0 || viewport <= 0) return 0;
  return Math.max(0, Math.min(1, (viewport * .82 - top) / (height + viewport * .45)));
}

/** 帧率无关的短程跟随，停止滚动后收敛，不产生永久帧循环。 */
export function approachVoyage(current: number, target: number, deltaMs: number) {
  if (Math.abs(target - current) <= .001) return target;
  const dt = Math.max(0, Math.min(50, deltaMs));
  return current + (target - current) * (1 - Math.exp(-dt / 95));
}

export function mountVoyage(root: HTMLElement, scenes: Scene[]) {
  if (!scenes.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const life = new AbortController();
  const { signal } = life;
  let pending = 0;
  let suspended = false;
  let active = '';
  let lastTime = 0;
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
    const render = (raw: number) => {
      const progress = Math.max(0, Math.min(1, raw));
      current = progress;
      const value = Math.round(progress * max);
      if (last === value) return;
      last = value;
      const normalized = value / max;
      const title = scene.draw(normalized);
      const label = Math.round(normalized * 100) + '%';
      input.value = String(value);
      input.setAttribute('aria-valuetext', title + ' · ' + label);
      stage.textContent = title;
      percent.textContent = label;
      scene.section.style.setProperty('--voyage-progress', String(normalized));
    };
    const syncButton = () => {
      button.setAttribute('aria-pressed', String(follows));
      button.disabled = motion.matches;
      input.step = motion.matches ? '100' : '1';
    };
    input.addEventListener('input', () => { follows = false; syncButton(); render(input.valueAsNumber / max); }, { signal });
    button.addEventListener('click', () => { follows = !follows; syncButton(); schedule(); }, { signal });
    const syncMotion = () => {
      follows = !motion.matches;
      syncButton();
      if (motion.matches) render(Math.round(input.valueAsNumber / 100) / scene.segments);
      schedule();
    };
    motion.addEventListener('change', syncMotion, { signal });
    syncButton();
    render(input.valueAsNumber / max);
    control.hidden = false;
    return [{ section: scene.section, follows: () => follows, advance: (target: number, dt: number) => {
      render(approachVoyage(current, target, dt));
      return Math.abs(current - target) > .001;
    } }];
  });

  function frame(time: number) {
    pending = 0;
    if (suspended || document.hidden || signal.aborted) return;
    const dt = lastTime ? time - lastTime : 16;
    lastTime = time;
    const height = window.innerHeight;
    // 先批量读取布局，再更新属性，避免滚动帧内交错读写导致同步重排。
    const positions = items.map(item => ({ item, rect: item.section.getBoundingClientRect() }));
    let nearest = '';
    let distance = Infinity;
    let moving = false;
    for (const { item, rect } of positions) {
      if (rect.bottom <= 0 || rect.top >= height) continue;
      const d = Math.abs(rect.top + rect.height / 2 - height / 2);
      if (d < distance) { distance = d; nearest = item.section.dataset.voyageChapter ?? ''; }
      if (item.follows() && !motion.matches) moving = item.advance(voyageProgress(rect.top, rect.height, height), dt) || moving;
    }
    if (nearest !== active) {
      active = nearest;
      for (const link of links) {
        if (link.dataset.voyageLink === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
    if (moving) schedule();
    else lastTime = 0;
  }
  function schedule() {
    if (!pending && !suspended && !document.hidden && !signal.aborted) pending = requestAnimationFrame(frame);
  }
  function cancel() { if (pending) cancelAnimationFrame(pending); pending = 0; lastTime = 0; }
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
