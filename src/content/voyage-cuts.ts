import type { Universe } from './universes.ts';

/** 五次匹配剪辑：共同的视觉线索从上一章进入下一章，非物理仿真。 */
export const voyageCuts = [
  {from:'memrix',to:'framix',title:'当光留下痕迹，瞬间拥有了形状。',en:'MATCH CUT / LIGHT TO TIME'},
  {from:'framix',to:'mind',title:'离散的瞬间汇成线索，未选择的路径逐渐显现。',en:'MATCH CUT / TIME TO MIND'},
  {from:'mind',to:'aether',title:'一个回应，穿越了两个世界之间的暗处。',en:'MATCH CUT / MIND TO CONNECTION'},
  {from:'aether',to:'fabric',title:'相连的世界彼此交织，关系成为空间的纹理。',en:'MATCH CUT / CONNECTION TO SPACE'},
  {from:'fabric',to:'appserver',title:'交织的空间围绕共同的中心，变化获得秩序。',en:'MATCH CUT / SPACE TO ORBIT'},
] as const satisfies readonly {from:Universe['slug'];to:Universe['slug'];title:string;en:string}[];
