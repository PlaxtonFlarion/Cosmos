import {createPageLifetime} from './page-lifetime.ts';
import {createNarrativePlayback} from './narrative-playback.ts';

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
