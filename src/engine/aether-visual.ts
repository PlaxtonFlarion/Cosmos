/** 构建期图面语法：不生成事实，不推断成功状态或真实连线。 */
export const aetherOptics={
 constellation:{left:'#234862',right:'#494157',edge:'#9ab9ce',field:'M20 105H340M180 20V202'},
 connection:{left:'#204b61',right:'#42536a',edge:'#8abed1',field:'M20 88H340M20 122H340'},
 signal:{left:'#274764',right:'#514460',edge:'#a1c3e0',field:'M20 91Q100 63 180 91T340 91M20 119Q100 147 180 119T340 119'},
 control:{left:'#29445e',right:'#605046',edge:'#c3bdad',field:'M117 22V202M243 22V202'},
 scheduling:{left:'#244b62',right:'#4b4762',edge:'#8ab6d2',field:'M20 105Q180 20 340 105M20 105Q180 190 340 105'},
 execution:{left:'#29435e',right:'#544958',edge:'#c0b9ca',field:'M20 80L180 105L340 80M20 130L180 105L340 130'},
 evidence:{left:'#293e59',right:'#554661',edge:'#b0b8d5',field:'M20 105H340M20 114H340'},
 governance:{left:'#2c455c',right:'#5c504e',edge:'#cfbea7',field:'M20 30L180 23L340 30M20 194L180 201L340 194'},
} as const;
export type AetherVisualDomain=keyof typeof aetherOptics;
// 每章独立几何标识，局部坐标 0–48；装饰图形不表达实际设备拓扑或因果。
export const aetherGlyphs={
 'hybrid-topology':'M8 12L24 24L40 12M24 24V40M5 9H11V15H5ZM37 9H43V15H37ZM21 37H27V43H21Z',
 'node-identity':'M24 4L39 13V33L24 44L9 33V13Z M24 12L32 17V29L24 35L16 29V17Z',
 'device-discovery':'M24 24m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M24 24m-15 0a15 15 0 1 0 30 0a15 15 0 1 0-30 0M24 24L40 8',
 android:'M13 6H35V42H13Z M17 12H31V34H17Z M21 38H27',
 ios:'M13 5H35V43H13Z M19 9H29M18 15H30V34H18Z M20 39H28',
 'connection-lifecycle':'M5 17H19L24 24L29 17H43M5 31H19L24 24L29 31H43',
 encoding:'M5 12H15V36H5ZM19 12H29V36H19ZM33 12H43V36H33ZM8 18H12M8 24H12M8 30H12',
 streaming:'M4 24Q24 2 44 24M4 24Q24 46 44 24M4 24H44',
 congestion:'M5 12H13V36H5ZM15 16H23V36H15ZM25 21H33V36H25ZM35 27H43V36H35Z',
 'remote-control':'M7 8V40M16 8V40M32 8V40M41 8V40M7 24H41',
 'ui-automation':'M8 8H40V40H8Z M14 14H34V23H14ZM14 28H23V34H14ZM28 28H34V34H28Z',
 'device-lease':'M6 24H42M6 16V32M24 12V36M42 16V32M15 20H33V28H15Z',
 'device-pool':'M24 24m-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0M24 5V13M43 24H35M24 43V35M5 24H13',
 'parallel-scheduling':'M5 8H43V17H5ZM5 20H43V28H5ZM5 31H43V40H5Z M17 8V40M31 8V40',
 requeue:'M7 11H30L41 24L30 37H7M7 24H25M7 19L2 24L7 29',
 'app-installation':'M24 4L42 14V34L24 44L6 34V14Z M6 14L24 24L42 14M24 24V44',
 'automation-jobs':'M4 8H16V20H4ZM18 18H30V30H18ZM32 28H44V40H32ZM16 14H24V18M30 24H38V28',
 'ai-mcp':'M5 8H18V21H5ZM30 8H43V21H30ZM17 30H31V43H17ZM12 21V26H36V21M24 26V30',
 timeline:'M4 24H44M9 18V30M19 15V33M29 18V30M39 15V33',
 'execution-evidence':'M10 5H32L39 12V43H10Z M32 5V12H39M16 19H33M16 26H33M16 33H27',
 'pending-recovery':'M5 24H18M30 24H43M18 8V40M30 8V40M21 18L27 30',
 'account-permissions':'M24 4L41 11V27L24 44L7 27V11Z M24 12V34M15 23H33',
 'node-upgrades':'M8 18L24 6L40 18M8 30L24 42L40 30M24 6V42M16 23H32',
 'migration-rollback':'M9 6H39V18H9ZM9 30H39V42H9ZM16 18V30M32 18V30M28 25L32 30L36 25',
} as const;
export type AetherVisualKind=keyof typeof aetherGlyphs;
// 固定列内使用保守字符宽度拆行。保留原始字符，不缩小字号、不截断证据。
const weight=(c:string)=>c.codePointAt(0)!>127?1:/[A-Z]/.test(c)?.76:/[0-9a-z]/.test(c)?.64:.45;
export function aetherReadingLines(value:string):readonly string[]{
 const lines:string[]=[];let row='',width=0;
 for(const c of value){const w=weight(c);if(row&&width+w>6.15){lines.push(row);row='';width=0;}row+=c;width+=w;}
 if(row||!lines.length)lines.push(row);
 return lines;
}
export function aetherReadingWidth(value:string){return [...value].reduce((sum,c)=>sum+weight(c),0);}
