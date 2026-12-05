/** 轻量异步边界；首个可见标识才请求 WebGL 模块，最新输入覆盖尚未完成的加载。 */
import type { InspectionView } from './brand-inspection.ts';
import { brandKinds, type BrandKind } from './brand-timeline.ts';
export type { BrandKind } from './brand-timeline.ts';
export type BrandFrame = {
  host: HTMLElement; kind: BrandKind; color: string;
  width: number; height: number; progress: number; x: number; y: number;
  inspection?: InspectionView;
  fusion?:{kind:BrandKind;color:string};
};
export type BrandRenderer = { show: (frame: BrandFrame | null,wake?:()=>void) => void; dispose: () => void };
export function isBrandKind(value: string | undefined): value is BrandKind {
  return brandKinds.some(kind => kind === value);
}

export function createBrandStage(load: () => Promise<{ createBrandRenderer: () => BrandRenderer }>) {
  let latest: BrandFrame | null = null;
  let wake:(()=>void)|undefined;
  let renderer: BrandRenderer | undefined;
  let requested = false;
  let factory:(()=>BrandRenderer)|undefined;
  let disposed = false;
  function fail(error:unknown){if(disposed)return;factory=undefined;renderer?.dispose();renderer=undefined;console.warn('三维标识不可用，保留矢量标识。',error);}
  function mount(){if(!latest||!factory||disposed)return;try{renderer=factory();renderer.show(latest,wake);}catch(error){fail(error);}}
  return {
    show(frame: BrandFrame | null,requestFrame?:()=>void) {
      if (disposed) return;
      latest = frame;wake=frame?requestFrame:undefined;
      if (renderer) { renderer.show(frame,wake); return; }
      if(!frame)return;
      if(factory){mount();return;}
      if(requested)return;
      requested=true;
      try{
        void load().then(module=>{
          if(disposed)return;
          factory=module.createBrandRenderer;mount();
        }).catch(fail);
      }catch(error){fail(error);}
    },
    dispose() {
      disposed = true;
      latest = null;wake=undefined;
      factory=undefined;renderer?.dispose();renderer=undefined;
    },
  };
}
