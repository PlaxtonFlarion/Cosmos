import {incomingPhase,syncScaleLinks} from './scale-journey';
import { createNarrativePlayback } from './narrative-playback';

export function setSceneAttribute(node: Element, attribute: string, value: string | number) {
  const next = typeof value === 'number' ? value.toFixed(3) : value;
  if (node.getAttribute(attribute) !== next) node.setAttribute(attribute, next);
}

/** 阶段标题由服务端既有标记提供，客户端仅保留渲染身份。 */
export function bindSceneLabels(root:HTMLElement,draw:(progress:number)=>string){
  const labels=new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-stage-id]'),node=>[node.dataset.stageId,node.textContent??'']));
  return (progress:number)=>labels.get(draw(progress))??'';
}

/** 统一时间轴控制；场景仅绘制归一化进度并返回阶段标题。 */
export function mountNarrativeTimeline(root: HTMLElement, segments: number, draw: (progress: number) => string) {
  const slider = root.querySelector<HTMLInputElement>('input[type="range"]');
  const title = root.querySelector<HTMLElement>('[data-stage-label]');
  const progressLabel = root.querySelector<HTMLElement>('[data-progress-label]');
  const button = root.querySelector<HTMLButtonElement>('[data-play]');
  if (!slider || !title || !progressLabel || !button) return;
  const max = Number(slider.max);
  if (!Number.isInteger(segments) || segments < 1 || !Number.isInteger(max) || max < segments || max % segments !== 0) return;
  const keyframeStep = max / segments;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const portal=document.querySelector<HTMLElement>('[data-scale-portal]');
  const requested=incomingPhase();
  let handoff=requested!==undefined;
  const render = (progress: number) => {
    if(portal&&(handoff||progress!==0)){handoff=true;syncScaleLinks(portal,progress);}
    const value = Math.round(progress * max);
    const percent = Math.round(progress * 100) + '%';
    if (slider.value !== String(value)) slider.value = String(value);
    const name = draw(progress);
    if (title.textContent !== name) title.textContent = name;
    if (progressLabel.textContent !== percent) progressLabel.textContent = percent;
    setSceneAttribute(slider, 'aria-valuetext', name + ' · ' + percent);
  };
  const player = createNarrativePlayback({
    request: callback => window.requestAnimationFrame(callback),
    cancel: id => window.cancelAnimationFrame(id),
    render,
    onPlaying: playing => { button.textContent = playing ? '暂停' : '播放'; },
  });
  let visible = false;
  let suspended = false;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const eligible = () => visible && !document.hidden && !suspended && !motion.matches && !signal.aborted;
  const reconcile = () => {
    if (!eligible()) player.pause();
    button.disabled = !eligible();
  };
  const observer = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
        const entry = entries.find(item => item.target === root);
        if (entry) { visible = entry.isIntersecting; reconcile(); }
      })
    : undefined;
  const seek = () => {
    const value = motion.matches ? Math.round(slider.valueAsNumber / keyframeStep) * keyframeStep : slider.valueAsNumber;
    player.seek(value / max);
  };
  const syncMotion = () => {
    slider.step = motion.matches ? String(keyframeStep) : '1';
    seek();
    reconcile();
  };
  // 仅主动点击启动播放；挂起或离屏后不自行恢复。
  if(requested!==undefined)slider.value=String(Math.round(requested*max));
  syncMotion();
  slider.addEventListener('input',()=>{handoff=true;seek();},{signal});
  button.addEventListener('click', () => {
    if (player.isPlaying()) player.pause();
    else if (eligible()) player.play();
  }, { signal });
  motion.addEventListener('change', syncMotion, { signal });
  document.addEventListener('visibilitychange', reconcile, { signal });
  window.addEventListener('pagehide', event => {
    suspended = true;
    reconcile();
    if (!event.persisted) {
      observer?.disconnect();
      lifetime.abort();
    }
  }, { signal });
  window.addEventListener('pageshow', event => {
    if (event.persisted) { suspended = false; reconcile(); }
  }, { signal });
  root.hidden = false;
  observer?.observe(root);
}
