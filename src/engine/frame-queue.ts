import {createFrameQueueCore} from './frame-queue-core.ts';

/** 浏览器适配层负责原生帧接口，纯调度核心也供播放时钟复用。 */
export function createFrameQueue(active:()=>boolean,draw:(time:number)=>void,request=requestAnimationFrame,release=cancelAnimationFrame){
  return createFrameQueueCore(active,draw,request,release);
}
