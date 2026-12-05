/** 场景共享的纯渲染规则，不依赖 DOM、Three.js 或定时器。 */
export type RenderState = Readonly<{
  disposed: boolean;
  contextLost: boolean;
  inViewport: boolean;
  documentHidden: boolean;
  suspended: boolean;
  reducedMotion: boolean;
}>;

export const MAX_PIXEL_RATIO = 1.5;
export const MAX_BUFFER_PIXELS = 2_000_000;
export const MAX_FRAME_DELTA_SECONDS = 0.05;

export function canDraw(state: RenderState): boolean {
  return !state.disposed && !state.contextLost && state.inViewport &&
    !state.documentHidden && !state.suspended;
}

export function canAnimate(state: RenderState): boolean {
  return canDraw(state) && !state.reducedMotion;
}

/** 限制物理绘制缓冲区面积，不改变 Canvas 的 CSS 尺寸。 */
export function pixelRatio(width: number, height: number, deviceRatio: number): number {
  const w = Number.isFinite(width) ? Math.max(1, width) : 1;
  const h = Number.isFinite(height) ? Math.max(1, height) : 1;
  const dpr = Number.isFinite(deviceRatio) && deviceRatio > 0 ? deviceRatio : 1;
  return Math.min(dpr, MAX_PIXEL_RATIO, Math.sqrt(MAX_BUFFER_PIXELS / (w * h)));
}

/** 挂起后首帧不推进场景时钟，异常长帧的时间增量受限。 */
export function frameDelta(previous: number | null, now: number): number {
  if (previous === null || !Number.isFinite(previous) || !Number.isFinite(now)) return 0;
  return Math.min(MAX_FRAME_DELTA_SECONDS, Math.max(0, (now - previous) / 1000));
}

/** 质量改变绘制缓冲区及附加光学细节，不改变模型、叙事或 CSS 尺寸。 */
export const qualityScales=[1,.82,.64] as const;
export const qualityNames=['ultra','balanced','performance'] as const;
export const qualityDetails=[1,.75,.45] as const;
export type TimingSource='gpu'|'cpu-submit';
export function adaptiveQuality(){
  let tier=0,slow=0,fast=0,warm=3,cooldown=0,source:TimingSource|undefined;
  return {
    get tier(){return tier;},
    get name(){return qualityNames[tier];},
    get detail(){return qualityDetails[tier];},
    ratio(width:number,height:number,dpr:number){return pixelRatio(width,height,dpr)*qualityScales[tier];},
    // 切换场景、后台恢复和尺寸变化清除旧证据，保留已经获得的画质等级。
    reset(){slow=fast=0;warm=3;cooldown=0;source=undefined;},
    sample(ms:number,evidence:TimingSource='gpu'){
      if(!Number.isFinite(ms)||ms<0)return false;
      if(source!==evidence){source=evidence;slow=fast=0;warm=3;}
      if(warm>0){warm--;return false;}
      if(cooldown>0){cooldown--;return false;}
      if(ms>18){slow++;fast=0;}else if(ms<9&&evidence==='gpu'){fast++;slow=0;}else{slow=fast=0;}
      const next=slow>=6?Math.min(2,tier+1):fast>=24?Math.max(0,tier-1):tier;
      if(next===tier)return false;
      tier=next;slow=fast=0;warm=3;cooldown=12;return true;
    },
  };
}
