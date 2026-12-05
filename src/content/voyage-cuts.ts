import type { Universe } from './universes.ts';

/** 五次匹配剪辑：共同的视觉线索从上一章进入下一章，非物理仿真。 */
export const voyageCuts = [
  {from:'appserver',to:'memrix',title:'轨道的边缘，光开始远行。',en:'MATCH CUT / ORBIT TO LIGHT',out:'M-20 80 C100 -12 260 -12 400 80 S700 172 820 80 M0 120 C190 180 340 8 400 80 S610 145 800 40',into:'M-20 80 H400 L820 14 M400 80 L820 55 M400 80 L820 105 M400 80 L820 146'},
  {from:'memrix',to:'framix',title:'当光留下痕迹，瞬间拥有了形状。',en:'MATCH CUT / LIGHT TO TIME',out:'M-20 16 L400 80 H820 M-20 48 L400 80 M-20 112 L400 80 M-20 144 L400 80',into:'M0 80 H800 M210 17 L260 55 V143 L210 105Z M340 17 L390 55 V143 L340 105Z M470 17 L520 55 V143 L470 105Z M600 17 L650 55 V143 L600 105Z'},
  {from:'framix',to:'fabric',title:'相邻的瞬间，织成连续的空间。',en:'MATCH CUT / TIME TO SPACE',out:'M0 80 H800 M150 18 L200 52 V142 L150 108Z M310 18 L360 52 V142 L310 108Z M470 18 L520 52 V142 L470 108Z M630 18 L680 52 V142 L630 108Z',into:'M-20 30 Q180 125 400 80 T820 30 M-20 80 Q180 175 400 80 T820 80 M-20 130 Q180 35 400 80 T820 130 M180 0 Q330 80 180 160 M400 0 Q540 80 400 160 M620 0 Q470 80 620 160'},
  {from:'fabric',to:'mind',title:'关系之间，一条尚未选择的路径亮起。',en:'MATCH CUT / SPACE TO MIND',out:'M-20 25 Q200 140 400 80 T820 25 M-20 80 Q200 -15 400 80 T820 80 M-20 135 Q200 20 400 80 T820 135 M220 0 Q360 80 220 160 M580 0 Q440 80 580 160',into:'M-20 80 H280 L400 80 L820 15 M400 80 H820 M400 80 L820 145 M365 80 L400 52 L435 80 L400 108Z'},
  {from:'mind',to:'aether',title:'一个回应，穿越了两个世界之间的暗处。',en:'MATCH CUT / MIND TO CONNECTION',out:'M-20 15 L400 80 H820 M-20 80 H400 M-20 145 L400 80 M365 80 L400 52 L435 80 L400 108Z',into:'M0 80 H245 Q400 10 555 80 H800 M245 80 a58 58 0 1 0 116 0 a58 58 0 1 0 -116 0 M439 80 a58 58 0 1 0 116 0 a58 58 0 1 0 -116 0'},
] as const satisfies readonly {from:Universe['slug'];to:Universe['slug'];title:string;en:string;out:string;into:string}[];
