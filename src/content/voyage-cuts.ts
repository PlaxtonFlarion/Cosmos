import type { Universe } from './universes.ts';

/** 五次匹配剪辑：共同的视觉线索从上一章进入下一章，非物理仿真。 */
export const voyageCuts = [
  {from:'appserver',to:'memrix',title:'轨道的边缘，光开始远行。',en:'MATCH CUT / ORBIT TO LIGHT'},
  {from:'memrix',to:'framix',title:'当光留下痕迹，瞬间拥有了形状。',en:'MATCH CUT / LIGHT TO TIME'},
  {from:'framix',to:'fabric',title:'相邻的瞬间，织成连续的空间。',en:'MATCH CUT / TIME TO SPACE'},
  {from:'fabric',to:'mind',title:'关系之间，一条尚未选择的路径亮起。',en:'MATCH CUT / SPACE TO MIND'},
  {from:'mind',to:'aether',title:'一个回应，穿越了两个世界之间的暗处。',en:'MATCH CUT / MIND TO CONNECTION'},
] as const satisfies readonly {from:Universe['slug'];to:Universe['slug'];title:string;en:string}[];
