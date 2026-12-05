import type { ProductSlug } from './microcosm-schema.ts';

/** 教学问题与实验模型分离；不扩展任何未公开产品能力声明。 */
export const engineeringLessons = {
  appserver: {title:'可靠执行与效果账本',subtitle:'EFFECT / RECONCILIATION',nodes:['任务身份','持久化记录','效果提交','响应与恢复'],scenarios:['正常响应与重复请求','提交后响应丢失（去重）','提交后响应丢失（朴素重试）'],question:'响应没有收到，能否断定操作没有发生？',explanation:'比较同一任务身份在两种重试策略中的累计效果。这里假设效果可核对，真实跨系统操作需要独立的幂等契约或对账机制，不能仅靠本地状态保证 exactly-once。',exercise:'切换丢失响应场景，定位第 3 步，再逐步重试；对比两种策略最终的效果次数。'},
  memrix: {title:'分配、释放与观测基线',subtitle:'SAMPLE / RETENTION',nodes:['工作负载','采样窗口','当前内存','释放与基线'],scenarios:['完整释放','部分保留','额外缓存'],question:'内存增长一定意味着泄漏吗？',explanation:'相同周期负载产生分配峰值；释放后的基线更适合比较。缓存、运行时保留和真实泄漏可能产生相似趋势，实际诊断需要对象寿命与重复实验。',exercise:'观察三个负载周期，在第 3、6、9、12 步比较回落后的基线，而非只比较峰值。'},
  framix: {title:'时间戳、帧率与证据缺口',subtitle:'PTS / FRAME CLOCK',nodes:['时钟假设','接收帧','时间戳证据','缺帧记录'],scenarios:['恒定 30 fps','可变帧率并缺帧','可变帧率无缺帧'],question:'只知道帧数，能准确还原经过的时间吗？',explanation:'合成时间戳为事件时钟；固定帧率估计假设每帧间隔相同。缺帧或不等间隔会破坏假设，实际媒体分析应读取可靠时间戳。',exercise:'比较第 4、8、12 步的实际时间戳差和固定 30 fps 估计，找出误差来源。'},
  fabric: {title:'向量筛选与资源预算',subtitle:'VECTOR / BUDGET',nodes:['查询表示','候选比较','预算门限','接受集合'],scenarios:['预算 6 单位','预算收紧至 3','预算收紧至 1'],question:'方向相似就代表可以执行吗？',explanation:'这里按到达顺序比较单位向量余弦，接受阈值为 0.5，随后检查独立成本。它不是全局最优排序或事实判断，也不代表真实执行隔离。',exercise:'比较同一候选序列在不同预算中的接受集合，观察高相似度请求因预算不足被拒绝。'},
  mind: {title:'授权边界与工具效果',subtitle:'POLICY / EFFECT',nodes:['工具请求','当前策略','拒绝记录','获准效果'],scenarios:['只读授权','第五步后撤销全部授权','明确授予前六步部分写入'],question:'推演出的操作与已经授权的操作有什么区别？',explanation:'固定动作序列先经过当前权限判断，允许的动作才记录模拟效果。本实验不执行命令、调用模型或工具，不代表 ProxyMind 的实际权限实现。',exercise:'观察撤销后的所有请求被拒绝，再与显式写入授权对照；未授权效果始终应为 0。'},
  aether: {title:'设备调度与故障回队',subtitle:'QUEUE / RECOVERY',nodes:['等待队列','设备容量','执行中','完成回执'],scenarios:['三台设备并行','设备短时失效与恢复','单台设备串行'],question:'设备失效后，如何让任务不消失也不重复完成？',explanation:'离散事件模型假设任务等时、失败可重试，完成集合按任务身份去重。真实设备操作可能存在不确定效果，不能直接套用教学模型的自动回队策略。',exercise:'在第 3 步观察设备故障与回队；比较恢复后的完成数量与单设备串行。'},
} as const satisfies Record<ProductSlug,{title:string;subtitle:string;nodes:readonly string[];scenarios:readonly [string,string,string];question:string;explanation:string;exercise:string}>;

/** 四幕艺术观察与正常教学实验的推荐停靠点，不是实际状态映射。 */
export const engineeringStops={
  appserver:[0,2,3,12],memrix:[0,1,3,12],framix:[0,4,8,12],
  fabric:[0,3,6,12],mind:[0,2,6,12],aether:[0,2,4,12],
} as const satisfies Record<ProductSlug,readonly [number,number,number,number]>;
