# Fabric · The Geometry of Computation

## I.1 Knowledge Mapping · 知识体系勘察

源码基线：Fabric main `87c8d67`。检查了完整目录树（未截断，81 个树条目，含目录），以及 API 注册、认知服务、视觉推理、计算单元、Sandbox 门面/执行/状态/工作空间等关键源码。该版本无 README；本文依据源码静态审查，不代表实际部署、模型质量、安全性、吞吐或真实设备验收。只修改 Cosmos，不修改 Fabric 服务。公开教程只使用抽象架构与合成输入，不暴露真实配置、密钥、运行数据或内部地址。

## 章节规划：7 个领域、25 章

保留旧 18 个章节 ID 和全部 5 个导读锚点。新增 7 章，不将规划标记为独立发布。

| 领域 | 章节 ID | 教学依据与实验方向 |
| --- | --- | --- |
| Gateway | service-topology | API 与独立计算单元；请求到对应服务的路径 |
| | request-contract | 输入形状、必需字段、结构化响应与流式响应差异 |
| | request-admission | 认证、请求限流和错误响应；准入不等于任务执行 |
| Geometry | vector-representation | 合成向量、分量与表示；不宣称重建真实 Embedding 模型 |
| | high-dimensions | 高维投影与信息损失；二维图不是原空间 |
| | similarity | L2 归一化、内积及余弦；零向量和相同方向反例 |
| Cognition | embedding | 编码、向量形状、输入与结果身份 |
| | retrieval | 对显式传入候选评分、排序、Top-K；不冒充向量数据库或全库召回 |
| | rerank | CrossEncoder 对 query-candidate pairs 独立评分；响应分数与输入顺序对应，不冒充服务已完成重排 |
| Intelligence | inference | 模型装载、输入形状与推理边界 |
| | batch-throughput | 编码批次、吞吐与等待的合成对照；无实测性能承诺 |
| | compute-resources | 计算单元配置与资源限制，不假设通用集群调度器 |
| Vision | detection | 合成几何物体、检测框、类别与置信度 |
| | classification | 彩色/灰度输入、分类与模型输入通道 |
| | sequence-analysis | 帧区间、阶段变化与流式结果；不将预测当作真实时间真值 |
| Isolation | sandbox | Sandbox 生命周期与隔离范围 |
| | workspace | 文件、路径与工作目录 |
| | workspace-materialization | 工作空间来源、物化与准备失败 |
| | dependency-boundary | 依赖准备与网络限制；不提供绕过隔离方法 |
| | execution-security | 输入、路径、依赖与执行边界；不承诺安全证明 |
| Compute | compute-run | Run 身份与会话关联；稳定身份原理链接 AppServer |
| | sync-async-run | 同步返回、异步派发、状态查询与终态差异 |
| | quota | API 请求限制、执行超时和资源上限；不冒充全局配额调度系统 |
| | result-retention | 结果、退出码、输出截断、产物及 TTL |
| | compute-recovery | Run 记录、幂等映射及状态缺失；不承诺无限期恢复或外部 exactly-once |

## 源码依据（模块级）

- 接入层：FastAPI 入口、请求路由与 middleware；API 层和计算单元分开部署。
- 认知层：Embedding 编码、L2 归一化、候选内积和 Top-K；CrossEncoder 返回各候选的评分。两者不是同一评分模型。
- 视觉层：YOLO 结构化检测；序列服务按输入通道选择分类单元，以生成器交付结果；帧区间、分类阶段与真实事件需区分。
- 隔离与执行：Sandbox 门面、DSL 编译、文件/工作空间准备、执行、异步 worker、Run 记录与带 TTL 的状态存储各自承担职责。
- 待深入核对：输入边界反例、错误路径、真实模型输出与运行环境；后续每章实施前重新对照对应源码，不复制潜在实现缺陷作为规范。

## 建设阶段

I Knowledge Mapping：本轮完成范围规划；下一轮建立 Fabric 专属发布注册表与首个真实教程切面。
II Spatial Language：Dimensional Weave，以空间网格、向量投影、计算单元、隔离边界为视觉语法，保持图文阅读轴线稳定。
III Living Experiments：以纯确定性合成模型覆盖各章反事实；复用 AppServer 已验证的原生条件、证据和阅读组件。
IV Cinematic Dynamics：只选确有连续历史的计算流程；不让模型评分或独立切面假装时间事件。
V Editorial Refinement：统一章级观察任务、读数规则、知识连接、原理与适用边界。
VI Definitive Edition：三引擎、三视口、模型一致性、可访问性、真实截图、性能预算和交付记录。

## 不重复建设

稳定身份、外部效果等通用原理由 AppServer 主讲；Fabric 展示这些原理在计算运行中的具体边界。Fabric 主讲计算隔离、资源容量与视觉分类，保留跨世界知识关联。不得把教育关系解释为仓库依赖、真实服务调用或共享状态。当前新增的是规划与设计记录，尚未上线独立 Fabric 教程。

## II.7 基础教程实现收口

七领域 25 章、88 个独立合成实验、50 条世界内知识关联已实现；保留全部五个历史导读锚点。基础图面采用静态 SVG、原生单选与共享证据组件，不增加客户端模块。此为实现范围记录，不是同版本发布通过证明。III 阶段以真实语义、图形可读性、反事实覆盖和缺陷修复驱动，随后再建设连续知识影片。

## III.1 实验架构

七个领域保留独立的严格类型数学/工程模型及 SVG 图形组件；章节装配由 FabricExperiment、条件与证据装配由 FabricExperimentCase 统一。领域组件只负责章级标题、模型选择与图形绑定。fabric-experiments.ts 是构建期纯模型索引，供全量验收使用，不进入客户端运行时；内容层不导入模型层。88 个条件、25 章、原有锚点及原生单选契约保持不变。跨世界验收按 world 和 chapter 身份检索期望模型，不依赖全站章节 ID 不冲突的假设。验收仍以对应提交的实际 CI 为准。

## III.2 语义精度（第一批）

以 Fabric 87c8d67 的 rt_inference.py、embedding.py、schemas/embedding.py、sandboxes/runs.py、tasks.py 和 facade.py 为依据：补齐彩色/灰度预测分支、极小非零向量与独立超时终态；K 的教学范围对齐 API 1–50。图形中运行中节点不再标作完成，极小向量长度不再硬编码为 1。此轮合成实验由 88 增至 91，章节及链接保持不变。编码服务的仅候选路径存在需独立核查的拆分行为，教程限定有查询的编码示例，不将其假定为正确返回。数值为教学双精度近似，不等价于 NumPy float32 逐位结果。其余领域的深度反例及实际视觉验收仍待后续，不宣称全量语义审计完成。

## III.2.2 语义精度（第二批）

新增五个反例：下半平面方向弧线、模型就绪但推理失败、分类阈值相等、空白文件路径、根目录准备失败。几何弧线的 sweep 由实际 B 半平面决定；等距 XY 保持不变，移除越出坐标平面的纵轴刻度。检测分区线原本已正确对应 0.33 / 0.66，保留不变；补充已舍入评分、位置和面积分段的可读证据，不重新模拟 Python 舍入行为。分类最大值恰等阈值为有效类别，根目录失败后所有已声明来源不得执行。全部条件由 91 增至 96，证据指标 288 项；七领域 25 章、50 条关联不变。来源为固定 Fabric 87c8d67；模型生命周期为合成实验，不是服务故障注入。下一阶段仍须进行同版本视觉与响应式验收。
