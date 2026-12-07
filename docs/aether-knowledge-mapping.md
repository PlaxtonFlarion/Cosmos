# Aether · The Continuity of Connection

## I · Knowledge Mapping / 知识勘察与范围冻结

Cosmos 中的 Aether 知识世界以连接、控制权与可核对的设备证据为主线。以 AppServer 与 Fabric 相同品质标准建设，不要求实验数或迭代轮次机械一致。仅改 Cosmos；不改变 Aether 产品、控制台、真实服务、宏观双星叙事或其他世界。

产品源码基线：[Aether d2f29f7](https://github.com/PlaxtonFlarion/Aether/tree/d2f29f778c540096b08acfdefc3d0e9beeb590bf)。完整递归目录树 1019 个条目（含目录，未截断）。审查 README、架构说明及节点身份、发现、清单提交、控制获取、续租、候选选择、调度与证据投影的代表性实现。其余模块先建立源码索引，每章实现前复核具体控制流与边界，不宣称已完成全仓语义审计或真机测试。现有 8 领域 24 个规划主题及 5 个历史导读锚点保持不变；本轮没有新增独立教程或发布链接。

## 八领域、二十四章

| 领域 | 章节 ID | 教学问题 / 合成实验 | 复核入口（固定源码基线） |
| --- | --- | --- | --- |
| Constellation | hybrid-topology | 单活动中心、分布式节点与设备；连接不等于控制就绪 | docs/architecture.md、internal/server/bootstrap.go |
| | node-identity | 持久身份、候选注册与确认回执；同中心重启与中心变更 | node/runtime/identity.go |
| | device-discovery | 有界并行发现、单驱动在途门、迟到结果与清单上限 | node/provider/registry.go |
| Connection | android | 设备发现、画面、Appium 控制就绪分别观察 | node/provider/android/、node/automation/ |
| | ios | USB、WDA、视频与 Appium 能力分离 | node/provider/ios/、node/automation/ |
| | connection-lifecycle | 连接建立、清单提交、generation 与断线；在线不等于可控 | internal/transport/inventory_commit.go、node/runtime/connection.go |
| Signal | encoding | 编码帧、关键帧与独立截图；不同证据不可互换 | node/media/peer.go、node/provider/android/stream.go |
| | streaming | Android WebRTC、授权转发与截图降级；iOS MJPEG | docs/architecture.md、internal/server/video.go、node/provider/ios/ios_stream.go |
| | congestion | 有界队列、码率调整与新鲜度；不把请求帧率当实测 | node/media/adaptation.go、internal/transport/stream.go |
| Control | remote-control | 控制、媒体、结果回执分离 | internal/core/control.go、node/runtime/commands.go |
| | ui-automation | 共用 Appium 会话与动作串行；不演示绕过锁屏或权限 | node/automation/session.go、actions.go |
| | device-lease | 独占租约、epoch、有效期与单调续租；接收端验证 | internal/core/control.go、node/runtime/lease_renewal.go |
| Scheduling | device-pool | 注册、可见、可控、候选与实际占用分别计数 | internal/core/device_selection.go |
| | parallel-scheduling | MaxJobs、候选约束、预留与最终租约 | internal/core/scheduler_tick.go |
| | requeue | 排队、失效、已执行及未知结果；只对明确安全的教学情形回队 | internal/core/scheduler.go、job_queue_check.go |
| Execution | app-installation | 上传/共享包、缓存、安装及回执分离 | internal/core/install.go、node/runtime/install.go |
| | automation-jobs | 计划、运行身份、步骤和有序证据 | internal/jobapi/plan.go、progress.go |
| | ai-mcp | Chat 与 MCP 共用工具与授权，不复制执行后端 | internal/tools/、internal/server/mcp.go、docs/chat-context.md |
| Evidence | timeline | 日志、帧、事件时间基准与观察缺口 | internal/evidence/journal.go、node/runtime/evidence_projection.go |
| | execution-evidence | 有界文本、产物引用及证据投影；引用不证明文件存在 | internal/jobapi/evidence.go |
| | pending-recovery | 未决动作的身份与可信回执，不盲目重试 | docs/console-effect-ledger.md、internal/core/console_effect.go |
| Governance | account-permissions | 角色、作用域、设备权限与实际授权分离 | internal/core/access.go、internal/server/governance.go |
| | node-upgrades | 排空、签名校验、程序切换与新 generation | docs/node-upgrades.md、node/updater/ |
| | migration-rollback | 同版本证据、备份、切换、回滚与独立批准 | docs/migration-rollback-readiness.md、docs/releasing.md |

## 首批可验证的不变量

- 节点身份：已保存身份绑定中心，缺少有效身份不能直接复用；完整注册回执与候选一致后才提交身份检查点。不要展示真实凭据或注册请求。
- 清单：驱动注册身份稳定；每个驱动同一时刻仅一个在途发现，超时轮次不能强制终止底层驱动，迟到结果不得跨轮发布。超过整轮上限无可发布清单。中心先提交存储清单，再标记连接的清单就绪与 generation。
- 资源选择：排除归档、升级、排空、非 ready、控制未就绪、已预留、平台/设备/步骤不匹配等候选；权限筛选不等于原子租约取得。调度还受 MaxJobs、有效任务主体与队列期限约束。
- 续租：身份、epoch、当前和新期限及上下文均须有效；迟到的有效续约不能缩短现有期限。
- 证据：任务证据投影截断有界 UTF-8 文本并标记非法引用；合法产物 ID 不证明文件存在、访问授权或安装成功。

## II–VI 建设路线

| 阶段 | 目标 |
| --- | --- |
| II Spatial Language | Binary Radiance：双端光学、连接桥、离散设备节点及独立媒体/控制轨迹；复用 KnowledgeChapter、KnowledgeScene 与 KnowledgeEvidence。按领域逐批实现后再登记真实路由。 |
| III Living Experiments | 构建期纯类型模型、原生条件选择、固定画幅及五轨道共享证据布局。覆盖合法路径和边界反例；保留未确认结果，不模拟真实设备命令。 |
| IV Cinematic Dynamics | 三部影片候选：连接与清单（4 帧）、独占控制生命周期（5 帧）、排空与签名升级（5 帧）。14 帧是规划预算，须逐帧复核合法路径；复用 KnowledgeContinuum、导演时钟、空间节点及生命周期。 |
| V Editorial Refinement | 统一观察任务、读数、解释、适用边界、触控和键盘反馈；手机和桌面布局稳定，无外部图片或人物动物；不增加独立播放器、额外持续帧循环或公共预算。 |
| VI Definitive Edition | 同版本单测、类型、构建、安全、三引擎三视口、截图、可访问性与性能预算；建设冻结后仅处理缺陷。 |

## 跨世界职责

稳定身份、权威和未知效果由 AppServer 主讲；计算容量由 Fabric 主讲；时间采样和误差链接 Memrix、Framix；授权意图链接 ProxyMind。Aether 主讲设备接入、远程媒体、独占设备控制、资源调度及节点交付。保留 knowledge-plan.ts 中已有关系；这些是教学连接，不代表共享状态、真实集成或统一运行时。

下一批：Constellation 三章优先落地，用合成拓扑、身份与发现模型验证源码边界，且不将注册数量、连接在线与可用设备数混淆。未实现主题保持规划状态。所有真实设备、网络、凭据、运行数据、版本签名和发布批准均不由 Cosmos 教程触发或验证。

## II.1 Constellation · 首域实现

三章、十四个独立合成条件、42 项证据读数和六条世界内关联进入实际发布注册表，剩余 21 章仍为规划。复用公共章节、原生单选、五轨道证据布局及响应式审计；新增 AetherVisualFrame 与纯模型，无新增客户端脚本或公共 CSS。保留五个历史导读入口。节点拓扑、身份和发现均为合成快照，不接触真实设备；实际同版本 CI 与人工视觉检查尚待完成。

## II.2 Connection · 双平台连接

依据固定 Aether d2f29f7 的 android/android.go、ios/ios.go、runtime/inventory.go、model/contracts.go、transport/hub.go 及 inventory_commit.go，新增 Android、iOS、连接生命周期三章 18 个独立条件。累计六章、32 条件、96 项读数、12 条知识关联。复用星群装配与视觉框架，统一构建期实验索引，无新增公共 CSS 或客户端运行时。iOS 宽限快照不等于实时健康；回执匹配不等于动作成功。上轮普通构建 32be387 的预算档案 16033261656：非渲染 JS 30606/30720 B、WebGL 153226/153600 B、CSS 12385/12288 B、最大 HTML 24072/24576 B。Aether 仅文档版本 fae0ee2 的档案 16032684692 四项数字完全相同，CSS 超限 97 B 为既有全站阻塞；不改变无关世界、预算或门禁。当前版本验收仍以同提交 CI 为准。

## II.3 Signal · 媒体信号

依据 Aether d2f29f7 的 video-players.js、video-session.js、transport/stream.go、model/video.go 和 media/adaptation.go，新增编码、流传输与拥塞三章、19 条独立条件。累计九章、51 条件、153 项读数、18 条关联。区分 WebCodecs 关键帧门禁、媒体模式选择、16 包/16 MiB 计费边界与独立 JPEG 替换、码率候选的非对称持续和冷却时间；不承诺真实帧率或端到端时延。复用现有静态 SVG 与五轨道证据布局，图形装饰不计为证据；无新增运行时或公共 CSS。09323fc 的普通与候选单测、类型检查和构建已通过，静态预算检查仍失败，既有 CSS 阻塞不放宽；此提交须独立验收。

## II.4 Control · 控制权

依据 Aether d2f29f7 的 core/control.go、runtime/commands.go、runtime/dispatch.go、runtime/lease_renewal.go、automation/session.go，新增远程操作、UI 自动化、独占租约三章及 21 个独立条件。累计 12 章、72 条件、216 项读数、24 条关联。明确等待后再校验、只读与未知写操作失败锁、节点授权与中心激活的分离、严格期限和单调续租。SVG 门与时限轨迹仅为装饰，不伪造实际控制。复用公共布局与原生选择，不增客户端运行时或公共 CSS。上一轮 dcabcd3 普通及候选单测、类型检查、构建、依赖审计通过；既有静态预算检查仍失败，未放宽门禁。当前提交须独立验收。

## II.5 Scheduling · 星群协同

依据 Aether d2f29f7 的 core/device_selection.go、scheduler_tick.go、scheduler.go、job_queue_check.go、job_execution_check.go、store/queries.go、store/store.go，新增资源池、并行调度、故障回队三章 22 个独立条件。累计 15 章、94 条件、282 项读数、30 条关联。候选与原子租约、临时预留与持久领取、排队保持与运行后中断严格分离；服务重启或断线后的未知效果不能自动重放。复用双星静态框架和原生交互，不增加运行时、依赖或公共 CSS。上轮 8cf7272 安全候选单测、类型检查、构建及依赖审计通过；静态预算检查仍失败，普通完整 CI 未确认，不降低门禁。此版本须独立验收。

## II.6 Execution · 意图与执行

依据 Aether d2f29f7 的 core/install.go、runtime/install.go、jobapi/plan.go、jobapi/progress.go、tools/registry.go、server/mcp.go、server/chat.go，新增安装、自动化任务与 AI/MCP 三章 21 个独立条件。累计 18 章、115 条件、345 项读数、36 条关联。安装成功终态与字段核验、持久步骤投影与外部未知效果、工具入口与业务处理器独立；教学模型不运行真实安装、任务或工具。复用原生选择与固定图面，无新增客户端运行时、依赖或公共 CSS。上轮 54414cc 安全候选单测、类型检查及构建通过，静态预算检查失败；普通完整 CI 未确认。当前版本须独立验收。

## II.7 Evidence · 现实回响

依据 Aether d2f29f7 的 evidence/journal.go、jobapi/evidence.go、runtime/evidence_projection.go、core/console_effect.go、store/console_effects.go，新增时间线、执行证据及未决恢复三章 24 个独立条件。累计 21 章、139 条件、417 项读数、42 条关联。区分最近摘要与完整事件、UTF-8 字节边界与引用格式、历史确认与当前权威、隔离凭证与未知原效果。合成逻辑时间及虚拟引用，不采集真实数据或重放操作。复用原生选择与固定画幅，无新增客户端运行时、依赖或公共 CSS。上一轮 9f51f4e 普通与安全候选单测、类型检查、构建和依赖审计通过；既有静态预算失败未解除，当前提交须独立验收。

## II.8 Governance · 秩序的延续 / 基础章节范围冻结

依据 Aether d2f29f7 的 core/access.go、store/upgrades.go、nodeupdate/release.go、runtime/upgrade.go、docs/node-upgrades.md、deploy/center/deploy-center.py 与 docs/migration-rollback-readiness.md 当前安全边界，新增账号权限、节点升级、迁移回滚三章 26 个独立条件。累计八域 24 章、165 条件、495 项读数、48 条世界内关联。角色与归属、候选校验与排空、新版确认与持久完成、部署日志解除与发布授权独立。教学快照不执行实际升级、迁移、回滚或授权。

基础章节规模冻结：不继续扩充章节；下一阶段统一检查实验语义、视觉差异与响应式布局，然后建设既定三部连续知识影片（Awakening、Sovereignty、Rebirth），复用公共连续影片系统，按同版本测试与实际截图驱动收口。上一轮 9469472 普通与安全候选单测、类型检查、构建、依赖审计通过，既有静态预算失败未解除。本轮无新增公共 CSS、外部依赖或客户端运行时；当前提交须独立验收。冻结范围不代表最终发布资格。

## III.1 Living Experiments · 全域视觉语法

冻结八域 24 章、165 条件、495 项读数和 48 关联。将统一三节点图面与累积的领域分支替换为八域独立光学配置、24 个局部几何符号及三列独立读数框；取消容易被解读成实际因果路径的通用连线。强调状态只用于视觉强调，不表示成功/失败；图形不新增工程事实。统一 360×252 固定图面，16 单位文字、最多双行、原值不删减，使用 SVG tspan 而非新增运行时。新增 990 项标签/读数完整性检查，响应式审计覆盖六项图面文字及底部说明的真实字号、投影、列边界与重叠。上一轮 c3251d0 普通/候选单测、类型检查、构建和依赖审计通过，既有静态预算失败未解除。新视觉不等于实机验收；以同版本 CI 与真实截图为准。

## III.2 Semantic Dynamics · 条件语义焦点

八域 24 章、165 条件规模不变。为每个独立条件显式指定一个读数焦点及五种语义（观察、边界、等待、拒绝、未确认）；形状、线型与中文提示共同表达，不从三项布尔强调值推断成功。历史失败报告可作为已观察事实，未知写入仍为未确认，隔离凭证不变更原效果。固定读数列内渲染局部标记，不新增运行时、动画、CSS 或因果连线。专项测试逐一验证条件覆盖、模式差异与关键反例；响应式审计验证唯一焦点、几何列边界、装饰属性。III.1 普通与候选单测、类型检查、生产构建通过，浏览器与发布审计尚未确认；既有预算失败未解除。进入影片建设前仍需跟踪同版本验收，不声明实机画面已通过。

## IV.1 Cinematic Dynamics · 三部连续影片

Awakening（hybrid-topology，4 帧）、Sovereignty（device-lease，5 帧）、Rebirth（node-upgrades，5 帧）均采用独立合成正向历史；不拼接互斥实验。连接、清单、候选；预留、节点确认、中心激活、动作响应、释放清理；旧版排空、候选校验、切换、新鲜构建与持久确认分别保留边界。三部共 14 历史帧，使用既有 KnowledgeContinuum、导演时钟、空间证据索引、原生播放及页面生命周期；仅新增构建期历史模型与双星光学 SVG，不增加播放器、帧循环、公共 CSS 或客户端依赖。专项测试覆盖历史边界、正反向观察、空间取证、减少动效、无脚本首帧；发布测试加入 390/1440 三引擎及 Chromium 14 帧真实截图清单。III.2 普通/候选单测、类型检查、构建与依赖审计通过，既有静态预算仍失败；本提交需同版本验收，不声明真实截图已通过。

## V.1 Editorial Refinement · 历史阅读稳定性

IV.1 的 46ee076 普通与候选单测通过，但 Astro 类型检查均因 KnowledgeContinuum 对 AetherFrame 的结构联合类型收窄失败。e4081dc 增加显式类型守卫，不修改历史数据。V.1 在 Aether 影片启用同层网格，隐藏帧保留自然尺寸但不可见、不可交互，所有帧共享最大历史画幅，防止后续空间证据区随事件变化上下移动。统一图面读数为 16 单位、完整双行，正文 16px。新增 42 项影片读数及类型判别测试，发布验收扩展至 320/390/1440 三引擎，逐帧检查 1px 布局漂移、隐藏帧隔离与正文。三部影片及 24 章/165 条件规模冻结。III.2 预算档案 16035985360 确认非渲染 JS 30606/30720、WebGL 153226/153600、CSS 12385/12288、最大 HTML 24072/24576 B；新版本添加极小 Aether 专用 scoped CSS 规则，须重新测量，不宣称预算达标、不降低门禁。当前版本完整真实视觉验收仍待同提交证据。

## V.2 Final Editorial Pass · 最终编辑收口

范围冻结为八域 24 章、165 个条件、495 项读数、48 条世界内关联、10 项既有跨世界原理关系、5 个历史联合导读、3 部影片与 14 帧。补齐 Aether 知识星图已建成与待验收的文字区别；不改变其他世界。全部 165 个图面的语义焦点新增 SVG 描述，通过 aria-describedby 连接独立条件的焦点读数，不改变原始模型、标签与值。影片仅在播放器启用时保留最长帧尺寸，关闭脚本时不为不可访问的历史帧保留空白；原生实验仍可操作。新增完整星图真实链接、跨世界原理/导读锚点、无脚本高度及辅助技术描述测试。没有增加章节、影片、公共运行时或样式表。3b4bd76 安全候选单测、类型检查、生产构建及依赖审计通过；其真实预算档案 16036320737：非渲染 JS 30606/30720 B、WebGL 153226/153600 B、CSS 12385/12288 B、最大 HTML 24072/24576 B，Aether 最大治理页 19896 B；既有 CSS 仍超 97 B，未放宽门禁。普通完整 CI 及发布审计仍待确认，不以测试编写代替实测。V.2 提交需独立验收。

## VI · Definitive Edition — 建设冻结与最终交付门禁

建设基线：[28eafe8](https://github.com/PlaxtonFlarion/Cosmos/commit/28eafe86fc4c0524347b1aea8f9db3b2a3361bcc)。I–V 建设和编辑范围收口，转入 VI 缺陷驱动验收；不代表发布批准。不追求与 AppServer、Fabric 数量机械一致，沿用相同品质与验收门禁。不再预设新增内容或精修轮次。

| 冻结范围 | 数量 |
| --- | ---: |
| 知识领域 | 8 |
| 独立教程 | 24 |
| 合成实验条件 | 165 |
| 实验读数 | 495 |
| 世界内关联 | 48 |
| 跨世界原理关系 | 10 |
| 历史导读锚点 | 5 |
| 连续知识影片 | 3 |
| 影片历史帧 | 14（4 / 5 / 5） |

建设仅限 Cosmos 的 Aether 微观知识世界；不修改 Aether 产品仓库、真实设备及部署，不因其他世界的独立失败扩大改造。教学模型为源码固定版本 d2f29f7 的代表性合成场景，不是生产故障注入、真实性能或发布证据。保留原生单选、五轨道阅读、八域光学、语义标识、辅助技术描述、共享导演时钟及无脚本首帧。

### 同版本验收证据

[质量门禁 47766320668](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47766320668) 对应建设基线。收口撰写时任务快照如下，后续以实际最终结果为准：

| 任务 | 状态 | 已通过的检查步骤 | 已发现失败 |
| --- | --- | --- | --- |
| astro-security-candidate | in_progress | Run node --experimental-strip-types --test tests/*.test.mjs；Run npm run check；Run npm run build | Run node --experimental-strip-types scripts/check-dist.mjs |
| static-site | in_progress | Run node --experimental-strip-types --test tests/*.test.mjs；Run npm run check；Run npm run build | Run node --experimental-strip-types scripts/check-dist.mjs |
| dependency-audit | success | 生产依赖漏洞审计 | 尚无 |
| release-audit | in_progress | Run npm run build | 尚无 |

上一版本 3b4bd76 普通及安全候选单测、类型检查、构建、依赖审计通过；普通与候选静态预算检查失败。构建档案 16036320737 实测 CSS 超限 97 B，其余三项预算通过。旧版本证据不得代替建设基线；此文档提交也需独立核对。未取得完整发布审计档案，不宣称浏览器、截图或实机视觉验收通过。

### 交付资格清单

- [x] 建设范围冻结，24 章、165 个原生实验、3 部影片与 14 历史帧已实现。
- [ ] 核对建设基线完整普通/候选 CI、依赖审计及四项性能预算，保留真实失败记录，不降低门禁。
- [ ] 核对全部 24 章、165 条件、495 读数、48 内部关联、10 跨世界关系及五个历史锚点的浏览器验收；确认三个引擎与三视口的实际布局和交互报告。
- [ ] 核对 14 历史帧在三引擎、三视口的回看、播放生命周期、空间取证、无脚本及减少动效，检查 Chromium 实际 42 张截图（若任务失败或档案缺失，保留未完成状态）。
- [ ] 实机核对触屏、辅助技术及自动检查不能判定的材质、文字和可读性问题。
- [ ] 最终发布批准及部署验收。

自此停止计划性建设；只针对可复现的 Aether 教程缺陷提交修复并以同版本证据复验。全站共享 CSS 预算阻塞仍须作为发布门禁处理，但未经独立范围确认不改动其他世界。无新增缺陷则保持冻结。
