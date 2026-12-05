import type { ProductSlug } from './microcosm-schema.ts';

/** 原创知识只描述通用工程原理；使用手册和产品事实仍由既有来源维护。 */
export type KnowledgeChapter = readonly [
  id: string, title: string, question: string, insight: string,
  experiment?: 'mechanisms' | 'experiment'
];
export type KnowledgeWorld = Readonly<{
  name: string; signature: string; medium: string; question: string;
  chapters: readonly KnowledgeChapter[];
}>;
export const knowledgeWorlds = {
  "appserver": {
    "name": "秩序实验室",
    "signature": "GRAVITY OF ORDER",
    "medium": "因果轨迹与引力场",
    "question": "操作已经发生，却没有收到响应，秩序如何重建？",
    "chapters": [
      [
        "identity",
        "意图与身份",
        "为什么重试不是一个全新的任务？",
        "稳定的业务身份使多次请求可以归属于同一意图；请求次数与实际效果次数必须分别观察。"
      ],
      [
        "state",
        "状态与时间",
        "任务在中断前处于什么阶段？",
        "状态机约束允许的迁移，持久化事件提供恢复依据。记录状态不代表外部效果已经完成。"
      ],
      [
        "authority",
        "并发与权威",
        "两个执行者能否同时拥有同一任务？",
        "CAS 检查期望版本；Lease 限制临时所有权，Fencing 用递增令牌拒绝过期执行者。实际安全取决于效果接收端的校验。"
      ],
      [
        "effect",
        "效果与对账",
        "响应丢失后如何避免重复产生效果？",
        "先核对已有结果，再决定重试；跨系统一致性依赖可核对的效果、幂等协议或明确的补偿边界。",
        "mechanisms"
      ],
      [
        "recovery",
        "失序与恢复",
        "怎样验证恢复后没有额外副作用？",
        "以稳定任务身份追踪效果及最终回执；未知结果不是失败结果，不能直接以重放代替核对。"
      ]
    ]
  },
  "fabric": {
    "name": "空间编织场",
    "signature": "GEOMETRY OF MEANING",
    "medium": "向量投影与空间拓扑",
    "question": "相似的信息如何成为可检索、可计算的结构？",
    "chapters": [
      [
        "representation",
        "表示与维度",
        "如何让信息拥有可比较的坐标？",
        "向量是特征表示，不是原始信息本身。低维画面是教学投影，可能丢失距离关系。"
      ],
      [
        "similarity",
        "意义与距离",
        "方向接近意味着内容正确吗？",
        "余弦相似度比较方向而非事实真假；高相似度候选仍需独立验证。"
      ],
      [
        "selection",
        "检索与筛选",
        "相似的候选如何成为结果集合？",
        "阈值、候选顺序和排序目标会影响结果；不能把顺序筛选误认为全局最优。"
      ],
      [
        "budget",
        "计算与预算",
        "高分候选为何仍可能被拒绝？",
        "资源容量是独立约束；在合成场景中改变预算，观察接受集合随容量变化。",
        "mechanisms"
      ],
      [
        "isolation",
        "边界与隔离",
        "资源分配是否等于安全隔离？",
        "容量控制只约束消耗；访问边界、执行隔离与故障控制需要独立机制。"
      ]
    ]
  },
  "aether": {
    "name": "星群控制域",
    "signature": "CONSTELLATION OF DEVICES",
    "medium": "设备星群与连接信号",
    "question": "分散的设备怎样成为可协调的测试资源？",
    "chapters": [
      [
        "discovery",
        "发现与身份",
        "为何设备身份不能只用当前连接表示？",
        "设备身份与连接会话应区分；重连后需要重新核对可用状态。"
      ],
      [
        "connection",
        "远程与信号",
        "看到画面是否意味着指令已经完成？",
        "画面、指令传输与结果回执是不同证据；传输中断可能留下未知结果。"
      ],
      [
        "capacity",
        "容量与分配",
        "设备数量如何约束并行能力？",
        "可用容量不是注册数量；占用、失效与任务限制都会减少可调度资源。"
      ],
      [
        "dispatch",
        "并行与回队",
        "设备故障后，任务如何继续推进？",
        "在明确可安全重试的合成场景中，失效任务回队；完成集合按任务身份去重。",
        "mechanisms"
      ],
      [
        "evidence",
        "结果与证据",
        "如何区分任务已执行与已确认？",
        "日志、画面、事件和回执应关联任务身份；无法确认的外部效果必须单独处理。"
      ]
    ]
  },
  "memrix": {
    "name": "光谱观测站",
    "signature": "SPECTRUM OF LIGHT",
    "medium": "光谱采样与基线轨迹",
    "question": "内存上升是异常，还是正常工作负载的痕迹？",
    "chapters": [
      [
        "signal",
        "信号与采样",
        "离散采样能代表连续变化吗？",
        "采样窗口会影响可见峰值；观测值不是完整对象生命周期。"
      ],
      [
        "allocation",
        "分配与释放",
        "峰值之后发生了什么？",
        "工作负载产生分配，释放后可能仍有缓存或运行时保留；回落过程也是证据。"
      ],
      [
        "baseline",
        "基线与趋势",
        "怎样公平比较多次实验？",
        "保持输入、设备条件和观察阶段一致，比较多个周期后的基线。",
        "mechanisms"
      ],
      [
        "diagnosis",
        "异常与解释",
        "持续保留是否已经证明泄漏？",
        "增长趋势只能提出诊断线索，还需要对象寿命、重复实验及其他证据。"
      ],
      [
        "report",
        "证据与报告",
        "如何让观测结果能够复核？",
        "记录采样条件、指标口径及可重复场景，使趋势解释与原始证据关联。"
      ]
    ]
  },
  "framix": {
    "name": "时间解剖室",
    "signature": "ANATOMY OF TIME",
    "medium": "连续时间切片与证据轨迹",
    "question": "只看画面的数量，能否准确还原时间？",
    "chapters": [
      [
        "clock",
        "时钟与时间戳",
        "每一帧是否总是经过相同时间？",
        "固定帧率是假设；实际呈现时间可能不均匀，需依赖可信时间戳。"
      ],
      [
        "sequence",
        "切片与序列",
        "帧序列如何表达视觉变化？",
        "帧记录离散画面；顺序与时间基准共同决定如何解释变化。"
      ],
      [
        "gap",
        "缺口与误差",
        "缺帧时经过的时间消失了吗？",
        "接收帧数量可能减少，但事件时钟仍推进；对照固定帧率估计与真实合成时间戳。",
        "mechanisms"
      ],
      [
        "event",
        "事件与定位",
        "怎样选择视觉事件的起止边界？",
        "预先定义可观察条件，并记录采样误差及无法确认的帧，避免虚假的精确度。"
      ],
      [
        "comparison",
        "对照与结论",
        "如何比较两次耗时测量？",
        "保持事件定义、时钟及采集条件一致；将测量值和证据缺口一起呈现。"
      ]
    ]
  },
  "mind": {
    "name": "认知构造体",
    "signature": "ARCHITECTURE OF MIND",
    "medium": "几何决策结构与授权分支",
    "question": "从任务意图到外部效果，哪里需要明确授权？",
    "chapters": [
      [
        "intent",
        "意图与上下文",
        "任务描述是否等于执行许可？",
        "意图描述目标，授权规定允许的操作范围；二者不能互相替代。"
      ],
      [
        "proposal",
        "工具与提议",
        "工具可见是否意味着可调用？",
        "工具候选仅表示潜在能力；执行仍需符合当前策略及作用域。"
      ],
      [
        "policy",
        "权限与分支",
        "授权变化后，旧决定是否仍然有效？",
        "在每次操作发生时检查有效规则；撤销后的请求不得沿用已失效许可。",
        "mechanisms"
      ],
      [
        "effect",
        "执行与证据",
        "怎样区分提议、尝试和实际效果？",
        "保留不同阶段的证据；拒绝与未知结果也需要清晰记录。"
      ],
      [
        "feedback",
        "反馈与边界",
        "如何从结果更新下一步？",
        "使用可验证的结果与约束进行后续决策；教学图不展示真实模型内部推理。"
      ]
    ]
  }
} as const satisfies Record<ProductSlug, KnowledgeWorld>;

/** 现有真实页面锚点是唯一入口，不提前生成未实现的场景路由。 */
export function knowledgeHref(slug: ProductSlug, chapter?: string) {
  if (chapter && !(knowledgeWorlds[slug].chapters as readonly KnowledgeChapter[]).some(item => item[0] === chapter)) {
    throw new Error('未知知识章节：' + slug + '/' + chapter);
  }
  return '/microcosm/' + slug + '/#knowledge' + (chapter ? '-' + chapter : '');
}
export function getKnowledgeWorld(slug: ProductSlug): KnowledgeWorld {
  return knowledgeWorlds[slug];
}
