/** 宏观叙事与微观技术导航共享的公开产品注册表；按用户指定的学习难度递增排序。 */
export type UniverseDefinition = Readonly<{
  slug: string;
  name: string;
  number: string;
  title: string;
  en: string;
  theme: string;
  color: string;
  line: string;
  story: string;
  concepts: readonly string[];
  use: string;
  symbol: 'orbit' | 'light' | 'time' | 'space' | 'mind' | 'connection';
}>;

export const universes = [
  { slug:'memrix', name:'Memrix', number:'00', title:'光的重量', en:'The Weight of Light', theme:'LIGHT', color:'#e8cba0', line:'让存在留下痕迹。', story:'光穿过漫长的黑夜，留下遥远世界的微弱回声。不可见的消耗与变化，因观测而逐渐显露。', concepts:['内存观测','性能指标','趋势与基线'], use:'从观测指标、采样与性能分析的概念开始。', symbol:'light' },
  { slug:'framix', name:'Framix', number:'01', title:'时间的形状', en:'The Shape of Time', theme:'TIME', color:'#b4c9ef', line:'让瞬间成为证据。', story:'时间从不驻足。然而每一个瞬间都可以成为切片，连缀成变化的轨迹，让流逝重新被看见。', concepts:['视觉分析','时间序列','关键帧'], use:'从帧、视觉变化和证据的关系开始。', symbol:'time' },
  { slug:'mind', name:'Mind', number:'02', title:'星辰的自觉', en:'The Awakening of Mind', theme:'MIND', color:'#ceb9f2', line:'让思想触及现实。', story:'一颗星辰第一次向未知发问。它观察、推演、行动，并在人赋予的边界内探索现实。', concepts:['Agent Runtime','工具与模型','权限与执行'], use:'从智能代理的意图、工具调用与人类授权开始。', symbol:'mind' },
  { slug:'aether', name:'Aether', number:'03', title:'群星之间', en:'Between the Stars', theme:'CONNECTION', color:'#a5dfeb', line:'让远方触手可及。', story:'世界依旧相隔遥远，但无形的连接让观察者能够跨越距离，触及真实的另一端。', concepts:['真实设备','远程交互','多设备协作'], use:'了解真实设备接入与远程测试的基本概念。', symbol:'connection' },
  { slug:'fabric', name:'Fabric', number:'04', title:'空间的织物', en:'The Fabric of Reality', theme:'SPACE', color:'#a3d9cc', line:'让可能性拥有形态。', story:'空间如同无形的织物。相似的意义渐渐靠近，遥远的可能彼此交织，形成新的结构。', concepts:['云端计算','语义向量','推理与隔离'], use:'探索计算、语义空间与隔离执行的概念。', symbol:'space' },
  { slug:'appserver', name:'AppServer', number:'05', title:'引力的秩序', en:'The Order of Gravity', theme:'GRAVITY', color:'#d6e2f8', line:'万物流转，秩序永存。', story:'星辰诞生，轨道交错，星系相遇。在变化的世界里，秩序不是静止，而是让每一次变化都有迹可循。', concepts:['持久化运行时','状态机与事件','故障恢复'], use:'从任务身份与状态变化入手，理解可靠执行的边界。', symbol:'orbit' },
] as const satisfies readonly UniverseDefinition[];
export type Universe = (typeof universes)[number];
