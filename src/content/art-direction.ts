import type { Universe } from './universes.ts';

/** 六章艺术指导：与技术文档分离，不表示真实产品拓扑或物理模型。 */
type Direction=Readonly<{
  name:string;principle:string;macro:string;micro:string;
  motif:readonly string[];angle:number;
}>;
export const artDirections={
  appserver:{name:'轨道 / ORBITAL ORDER',principle:'在变化之中保留秩序',macro:'偏心轨道相互牵引，以稳定中心承载流动。',micro:'观察状态变化与恢复线索，而非假定系统永不失败。',motif:['M12 32 C12 8 108 8 108 32 S12 56 12 32','M25 51 C0 25 78 1 95 13 S120 39 25 51','M60 28 L64 32 L60 36 L56 32 Z'],angle:28},
  memrix:{name:'折光 / SPECTRAL TRACE',principle:'让不可见的变化留下痕迹',macro:'窄束光经过切面展开，暗部保留未被观测的空间。',micro:'结合时间窗口、基线和观测条件解释指标，不把单次采样当作全貌。',motif:['M6 32 H43 L65 10 L78 32 L65 54 L43 32','M78 32 L114 9 M78 32 L114 24 M78 32 L114 40 M78 32 L114 55'],angle:12},
  framix:{name:'切片 / TEMPORAL FRAME',principle:'从离散瞬间重建连续过程',macro:'错层时窗沿深度展开，读取线跨越切片之间的间隙。',micro:'区分时间戳、采样间隔和事件证据，避免将插值误认为事实。',motif:['M12 16 L36 7 V46 L12 55 Z M42 16 L66 7 V46 L42 55 Z M72 16 L96 7 V46 L72 55 Z','M4 32 H116'],angle:-18},
  fabric:{name:'织结 / SPATIAL WEAVE',principle:'让复杂关系具有可读的结构',macro:'两组曲线交织而不填满空隙，让负空间成为结构的一部分。',micro:'从关系、资源约束与隔离边界理解计算空间，不假定物理位置等同语义距离。',motif:['M4 16 Q32 54 60 16 T116 16 M4 32 Q32 70 60 32 T116 32 M4 48 Q32 10 60 48 T116 48','M30 4 Q55 32 30 60 M60 4 Q85 32 60 60 M90 4 Q65 32 90 60'],angle:42},
  mind:{name:'分岔 / BOUNDED INTENT',principle:'让可能性在边界内成为行动',macro:'三路光信号汇聚于晶核，清晰边界隔开潜在路径与实际行动。',micro:'区分模型推演、工具调用、授权与执行结果；意图并不自动构成许可。',motif:['M4 32 H40 L60 14 L80 32 L60 50 Z M80 32 L116 8 M80 32 H116 M80 32 L116 56','M60 25 L67 32 L60 39 L53 32 Z'],angle:-32},
  aether:{name:'双星 / SHARED HORIZON',principle:'独立世界共享有序的连接',macro:'两枚星核保留各自轮廓，以穿越暗处的光桥建立联系。',micro:'分别理解设备身份、资源占用和会话边界，而非将连接等同于控制权限。',motif:['M8 32 A20 20 0 1 0 48 32 A20 20 0 1 0 8 32 M72 32 A20 20 0 1 0 112 32 A20 20 0 1 0 72 32','M28 32 Q60 2 92 32 M28 32 Q60 62 92 32'],angle:5},
} as const satisfies Record<Universe['slug'],Direction>;
