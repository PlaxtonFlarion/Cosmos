type HorizonModule = { mountHorizon(canvas: HTMLCanvasElement): () => void };

/** 仅管理挂载前的异步边界；挂载后由场景独立管理生命周期。 */
export function bootstrapHorizon(canvas: HTMLCanvasElement, load: () => Promise<HorizonModule>): void {
  const host = canvas.parentElement;
  if (!host || typeof IntersectionObserver !== 'function' || typeof ResizeObserver !== 'function') return;
  let visible = false;
  let suspended = false;
  let closed = false;
  let requested = false;
  let loaded: HorizonModule | undefined;

  function close() {
    closed = true;
    observer.disconnect();
    window.removeEventListener('pagehide', onHide);
    window.removeEventListener('pageshow', onShow);
    document.removeEventListener('visibilitychange', reconcile);
  }
  function fail(error: unknown) {
    if (closed) return;
    close();
    canvas.hidden = true;
    console.warn('Horizon 加载失败，保留静态背景。', error);
  }
  function reconcile() {
    if (closed || suspended || document.hidden || !visible) return;
    if (!canvas.isConnected) { close(); return; }
    if (loaded) {
      const module = loaded;
      close();
      try { module.mountHorizon(canvas); }
      catch (error) {
        canvas.hidden = true;
        console.warn('Horizon 挂载失败，保留静态背景。', error);
      }
    } else if (!requested) {
      requested = true;
      void load().then(module => { if (!closed) { loaded = module; reconcile(); } }).catch(fail);
    }
  }
  function onHide(event: PageTransitionEvent) {
    if (event.persisted) suspended = true;
    else close();
  }
  function onShow(event: PageTransitionEvent) {
    if (event.persisted) { suspended = false; reconcile(); }
  }
  const observer = new IntersectionObserver(entries => {
    const entry = entries.find(entry => entry.target === host);
    if (entry) { visible = entry.isIntersecting; reconcile(); }
  });
  window.addEventListener('pagehide', onHide);
  window.addEventListener('pageshow', onShow);
  document.addEventListener('visibilitychange', reconcile);
  observer.observe(host);
}
