import {createPageLifetime} from './page-lifetime.ts';

type PlaybackOptions = {
  request: (callback: (time: number) => void) => number;
  cancel: (id: number) => void;
  render: (progress: number) => void;
  onPlaying: (playing: boolean) => void;
};

/** 单次播放时钟；调用方负责可见性和动效偏好，时钟不读取 DOM。 */
export function createNarrativePlayback(options: PlaybackOptions, duration = 16000) {
  if (!Number.isFinite(duration) || duration <= 0) throw new RangeError('播放时长必须为正数');
  let progress = 0;
  let playing = false;
  let pending: number | undefined;
  let last: number | undefined;
  let generation = 0;

  function pause() {
    generation++;
    if (pending !== undefined) options.cancel(pending);
    pending = undefined;
    last = undefined;
    if (playing) {
      playing = false;
      options.onPlaying(false);
    }
  }

  function schedule() {
    const token = generation;
    pending = options.request(time => {
      if (!playing || token !== generation) return;
      pending = undefined;
      // 长帧不补播失去的时间，避免后台恢复或主线程卡顿导致跳跃。
      const delta = last === undefined ? 0 : Math.max(0, Math.min(100, time - last));
      last = time;
      progress = Math.min(1, progress + delta / duration);
      options.render(progress);
      if (progress >= 1) pause();
      else if (playing && token === generation) schedule();
    });
  }

  function play() {
    if (playing) return;
    if (progress >= 1) {
      progress = 0;
      options.render(progress);
    }
    playing = true;
    options.onPlaying(true);
    schedule();
  }

  function seek(value: number, notify = true) {
    pause();
    progress = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
    if (notify) options.render(progress);
  }

  return { play, pause, seek, isPlaying: () => playing };
}

/** 宏观叙事与知识影片共享唯一的播放资格和页面生命周期控制。
 * 离屏、挂起及减少动效立即撤销播放；恢复资格不自动重播。
 */
export function mountNarrativePlayer(root:HTMLElement,button:HTMLButtonElement,motion:MediaQueryList,render:(progress:number)=>void,duration?:number){
  const player=createNarrativePlayback({
    request:callback=>requestAnimationFrame(callback),
    cancel:id=>cancelAnimationFrame(id),
    render,
    onPlaying:playing=>{button.textContent=playing?'暂停':'播放'},
  },duration);
  let visible=false;
  const life=createPageLifetime(reconcile,reconcile),{signal}=life;
  function reconcile(){
    button.disabled=!visible||!life.active()||motion.matches;
    if(button.disabled)player.pause();
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    visible=entries.some(entry=>entry.target===root&&entry.isIntersecting);
    reconcile();
  }):undefined;
  button.addEventListener('click',()=>{
    if(player.isPlaying())player.pause();
    else if(!button.disabled)player.play();
  },{signal});
  motion.addEventListener('change',reconcile,{signal});
  signal.addEventListener('abort',()=>observer?.disconnect(),{once:true});
  reconcile();observer?.observe(root);
  return {player,signal};
}
