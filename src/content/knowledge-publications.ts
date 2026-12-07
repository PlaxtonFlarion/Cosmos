import {aetherPublications} from './aether-publications.ts';
import type { ProductSlug } from './microcosm-schema.ts';

/** 独立章节实际存在才登记。与旧导读、长期规划及运行时模型分离。 */
export const genesisChapters=[
  {id:'system-boundaries',readout:'允许或拒绝来自事实所属域，不能仅由轮次数量推断。',observation:'比较客户端、运行时与计算平面的声明，辨认谁拥有对应事实的确认权。',signature:'BOUNDARIES',question:'谁有资格宣布一个事实？',insight:'客户端拥有本地意图与展示，持久运行时拥有远端生命周期，计算平面拥有计算结果。命令可以跨域，事实所有权不能随调用转移。',boundary:'本图只表达公开跨系统职责和通用权威原则，不展示私有部署、接口或数据。'},
  {id:'domain-model',readout:'登记不等于启动；领取队首与占用执行门必须共同更新。',observation:'比较轮次登记与执行门占用，观察哪些状态变化必须共同成立。',signature:'AGGREGATE',question:'哪些规则必须在同一聚合中保持一致？',insight:'聚合不是数据库表的别名。以会话内执行门为例，接受新轮次与占用执行权必须在一致性边界内完成；跨聚合的工具效果需要独立证据。',boundary:'聚合边界随业务不变量而定，不意味着所有数据都应进入单个事务。'},
  {id:'intent-identity',readout:'轮次数和队列不增长，才符合本例的重复提交复用；还须核对原载荷。',observation:'比较首次提交、同载荷复用与异载荷冲突，核对持久轮次和队列是否增加。',signature:'IDENTITY',question:'重复提交何时属于同一个命令？',insight:'幂等身份至少需要适当作用域、稳定键与冻结载荷。相同身份和载荷返回已有事实；同键不同载荷应拒绝，而不是覆盖旧意图。',boundary:'命令去重不能自动保证外部副作用只发生一次。'},
  {id:'durable-turn',readout:'观察连接变化不等于执行门变化，须核对同一持久身份。',observation:'比较连接、断线与恢复观察，核对 T1 的执行门和持久身份是否改变。',signature:'DURABLE TURN',question:'连接断开，任务是否停止？',insight:'远端生命周期与观察连接分离。持久运行时接受并记录命令后，客户端重连应观察同一身份，而非重新创建任务。',boundary:'教学假设持久记录可读取；实际执行接管还需要租约、检查点与效果核对。'},
  {id:'state-machine',readout:'当前状态须符合合法迁移；终态不能因启动请求复活。',observation:'比较合法迁移与终态复活尝试，辨认当前状态和允许的转换路径。',signature:'STATE TRANSITION',question:'状态可以任意跳转吗？',insight:'显式状态迁移规则拒绝不合法的命令；请求取消与确认终态分别建模。状态字段不是外部效果证据。',boundary:'以下状态机为简化教学模型，不是产品真实协议或完整状态集合。'},
  {id:'terminal-gate',readout:'执行门空闲须有权威终态依据，不能由断线或中断意图推断。',observation:'比较中断意图与终态确认，观察执行门何时真正释放。',signature:'TERMINAL GATE',question:'为什么收到中断确认也不能启动下一轮？',insight:'执行门保护同一会话的运行不变量。中断是控制意图，必须等到权威终态确认才释放门；断开观察连接不能替代终态。',boundary:'本例只允许单会话一轮执行；不同会话的并行和实际停止条件由具体契约定义。'},
  {id:'durable-queue',readout:'队列顺序与执行门共同判断领取结果，队列为空不等于执行结束。',observation:'比较登记、重启与领取，核对队首顺序以及执行门是否保持一致。',signature:'DURABLE QUEUE',question:'已排队的任务怎样穿过进程重启？',insight:'持久队列保存顺序和命令身份；重启后从持久事实恢复队列。启动队首与占用执行门须原子完成，不能因重复唤醒多启动一轮。',boundary:'本例采用单会话 FIFO；生产系统仍需公平性、取消、容量限制及失败恢复策略。'},
] as const;
export type GenesisId=typeof genesisChapters[number]['id'];
export const dynamicsChapters=[
  {id:'input-interrupt',readout:'命令身份和冻结目标不变；当前执行门不是旧命令的新目标。',observation:'改变请求目标与当前轮次，观察冻结目标是否被改写，执行门是否受影响。',signature:'CONTROL SIGNAL',question:'中断命令怎样避免影响下一轮？',insight:'输入和中断必须绑定稳定身份及目标轮次。重复控制命令返回原记录；旧目标不应被重定向到当前轮次。',boundary:'本例区分命令接受、终态确认和观察连接，不模拟实际网络协议。'},
  {id:'worker-scheduling',readout:'活动会话数须与 Worker 分配相符，不能把同会话重复领取算作并行。',observation:'比较不同 Worker 的领取请求，核对会话分配和活动数量。',signature:'WORKER ORBITS',question:'如何在有限 Worker 中保持会话执行不变量？',insight:'不同会话可以并行，同一会话仍受执行门约束；分配 Worker 与领取队首作为同一次教学转换。',boundary:'本例两名 Worker、两个会话，不模拟生产抢占、公平性或故障租约。'},
  {id:'cas',readout:'版本与令牌的变化反映权威更新，不证明旧执行者已经停止。',observation:'改变逻辑时间与预期版本，依次核对版本门禁、原租约和更新后的权威记录。',signature:'VERSION COLLISION',question:'两个执行者读到同一版本时谁能修改权威？',insight:'CAS 将版本比较与更新视为一个原子操作；失败必须重新读取，而非覆盖更新。',boundary:'CAS 保护本地权威记录，不直接保护外部效果。'},
  {id:'lease',readout:'当前逻辑时间须早于原截止，截止延长不代表获得新令牌。',observation:'比较到期前与到期时的续约，核对截止时间与执行身份是否改变。',signature:'TIME OF AUTHORITY',question:'租约到期后旧执行者还能续约吗？',insight:'续约必须匹配当前所有者、令牌及版本，且在有效期内完成；到期后重新竞争产生新令牌。',boundary:'逻辑时间示例不模拟实际时钟误差，租约本身不能停止外部旧请求。'},
  {id:'fencing',readout:'最高已见令牌与资源结果须一起读取，校验关闭的分支仅作反事实对照。',observation:'切换新令牌的观察状态与校验开关，比较旧请求能否通过资源屏障。',signature:'RESOURCE BARRIER',question:'资源端何时可以拒绝旧令牌？',insight:'接收端原子维护已见最高令牌；新令牌被观察后拒绝更旧的写入。同令牌重复请求仍需幂等机制。',boundary:'若资源未观察到新令牌，旧写入仍可能被接受；不承诺跨系统 exactly-once。'},
] as const;
export const persistenceChapters=[
  {id:'transaction',readout:'业务记录和待发布消息共同落盘，外部效果仍为独立读数。',observation:'比较未提交、原子提交与重复提交，核对业务记录、Outbox 和外部效果。',signature:'ATOMIC SPACE',question:'为什么事务提交不能只保存业务记录？',insight:'业务事实与待发布消息应在同一数据库事务内原子提交；失败时共同回滚。外部调用不属于这个本地原子边界。',boundary:'示例仅描述原子提交，不代表真实数据库隔离级别、锁或跨库事务。'},
  {id:'checkpoint',readout:'输入身份、游标、内部结果须对应同一持久快照。',observation:'比较落盘、崩溃与输入冲突，辨认真正可恢复的持久游标。',signature:'MEMORY CRYSTAL',question:'重启应该从内存进度还是持久检查点开始？',insight:'只有已经提交且与输入身份匹配的检查点可以恢复；检查点与内部进度一致更新，未落盘计算必须重新计算或核对。',boundary:'本例检查点只保存确定性内部计算，不用它证明外部效果已执行。'},
  {id:'outbox',readout:'代理接受次数可以增长而本地仍待确认；发布确认不等于消费完成。',observation:'比较确认丢失与重复投递，核对代理接受次数与本地发布状态。',signature:'SIGNAL CROSSING',question:'消息已发布但确认丢失，发送者能知道吗？',insight:'待发布记录与业务事实原子提交，发布确认独立持久化。确认丢失可能导致同一稳定消息重复投递，接收端需独立去重。',boundary:'本例只统计代理接受的消息，不把发布确认误作消费完成。'},
  {id:'tool-lifecycle',readout:'外部效果计数是教学真值，调用者须取得可信回执才能确认。',observation:'比较准备、未知结果与持久确认，区分账本状态和外部实际效果。',signature:'TOOL ORBIT',question:'发出工具调用是否意味着工具已经成功？',insight:'工具意图、授权、执行、外部效果和持久回执必须分离。准备记录及未知结果不能冒充已确认结果。',boundary:'本例假设已允许的合成工具与可查询效果，不调用任何真实工具。'},
  {id:'approval-lifecycle',readout:'批准状态与允许派发须一起判断，批准被消费不证明外部执行成功。',observation:'改变审批与调用条件，观察授权是否被消费以及派发是否获准。',signature:'AUTHORIZATION GATE',question:'一次批准能够被另一个调用或新载荷复用吗？',insight:'批准绑定调用身份、冻结载荷和当前审批版本；拒绝、过期或已消费的批准不能再次放行。',boundary:'授权消费在本地教学转换中原子完成，不等于外部执行成功。'},
  {id:'effect-ledger',readout:'完成账本与实际效果数不是同一指标；盲目重试可能产生重复效果。',observation:'比较未知结果、可信核对与盲目重试，核对外部效果数是否增加。',signature:'CAUSAL LEDGER',question:'为什么未知结果必须保留未知？',insight:'核对可信效果证据后才能确认；若无证据，不可盲目重试。完成账本可以阻止后续重复调用，却不能撤销历史副作用。',boundary:'核对依赖接收端可提供的权威结果；盲重试分支假设接收端不去重，不承诺跨系统 exactly-once。'},
] as const;
export const eternityChapters=[
  {id:'event-replay',readout:'游标只能连续推进，归约事件数不代表重新执行次数。',observation:'比较重复、缺口及身份冲突，观察连续游标何时可以推进。',signature:'EVENT CONSTELLATION',question:'断线后怎样恢复观察而不重新执行？',insight:'按轮次身份和连续序号归约事件，忽略已应用事件；发现缺口时停止推进游标并补齐缺失事件。回放是观察，不触发工具效果。',boundary:'示例假定权威日志不可变且序号连续；生产还需处理日志保留、快照及冲突检测。'},
  {id:'context-compaction',readout:'输入占用加输出预留不得超预算；容量足够不证明摘要正确。',observation:'改变必需信息与预算，核对输入占用、输出预留和停止请求的条件。',signature:'CONTEXT HORIZON',question:'上下文不足时，哪些信息必须保留？',insight:'先预留输出容量及必需指令、当前意图和未决操作证据，再考虑压缩历史。若必需信息仍超限，应停止请求而非静默丢弃。',boundary:'固定教学 token 预算，不调用 tokenizer 或模型；历史摘要质量需要独立验证。'},
  {id:'provider-stream',readout:'已公开片段与未决效果共同限制重试，尝试编号不代表输出连续。',observation:'比较未公开输出与部分输出中断，观察是否允许独立新尝试。',signature:'STREAM INTERFERENCE',question:'断流后可以把另一次生成直接接在旧输出后吗？',insight:'每次生成拥有独立尝试身份。未公开输出且无外部效果时可在预算内重试；部分输出已公开时应明确中断，不盲目拼接新尝试。',boundary:'本例采用保守重试策略，不承诺所有 Provider 的续传语义。'},
  {id:'failover',readout:'新所有者和令牌仅说明接管成功，外部效果须独立核对。',observation:'比较接管条件与未决效果证据，辨认新权威与外部结果确认的区别。',signature:'AUTHORITY REBIRTH',question:'新的执行者获得租约后是否可以立即重做外部调用？',insight:'接管先匹配权威版本与有效期，再恢复持久事实并核对未决效果；新令牌本身不证明旧执行者已经停止。',boundary:'复用合成 CAS 与恢复模型，可信未执行证据必须包含旧请求已静止的条件。'},
  {id:'reconciliation',readout:'本地账本相同也可能对应不同外部真值；无权威证据时保持未决。',observation:'比较权威结果、未执行证明与证据缺失，核对新增执行次数。',signature:'EVIDENCE HORIZON',question:'如何在相同本地记录与不同外部事实之间恢复秩序？',insight:'以权威证据决定保持未决、补齐确认或安全重试，而不是以超时推断失败。已完成记录不再执行。',boundary:'未执行证明与可信结果是教学输入，不模拟真实外部查询或可用性。'},
  {id:'observability',readout:'观察数量与去重结果不是完成证明，须有匹配身份的权威确认。',observation:'比较遥测、重复观察和权威确认，辨认哪些证据能证明持久完成。',signature:'OBSERVATION FIELD',question:'日志、指标和回执为何不能互相替代？',insight:'通过稳定关联身份与时间窗口核对证据，区分观察缺失、重复事件和实际效果。只有权威完成记录能证明对应的持久确认。',boundary:'本例展示观测覆盖与证据边界，不给出产品真实 SLO、吞吐或性能承诺。'},
] as const;
export const appserverPublications=[...genesisChapters,...dynamicsChapters,...persistenceChapters,...eternityChapters] as const;
export const fabricGeometryPublications=[
  {id:'vector-representation',signature:'VECTOR LATTICE',question:'向量的方向与长度分别表达什么？',insight:'向量用有序分量表示空间中的点或位移。同方向可以具有不同长度，改变单个分量会改变向量的位置与长度。',observation:'比较分量变化与等比例缩放，核对终点坐标及欧氏长度。',readout:'长度由全部分量共同决定；方向相同不代表两个向量相等。',boundary:'使用二维合成向量，不重建真实模型的语义表示。'},
  {id:'high-dimensions',signature:'DIMENSIONAL PROJECTION',question:'二维图中重合的两个点，在高维空间也相同吗？',insight:'投影保留指定坐标而丢弃其他分量。不同原始向量可以得到相同投影，原空间距离不能由投影距离完整恢复。',observation:'改变第三维与可见分量，比较原空间距离和二维投影距离。',readout:'投影距离为零仅说明保留分量相同，不证明完整向量相等。',boundary:'采用三维到二维的正交坐标投影，不代表真实降维算法或 Embedding 分布。'},
  {id:'similarity',signature:'ANGULAR RESONANCE',question:'归一化后，为什么长度不同的向量可以具有相同方向评分？',insight:'非零向量的余弦相似度为内积除以长度乘积。L2 归一化后，单位向量内积即余弦值；它不衡量绝对长度，零向量的余弦未定义。',observation:'比较同向、垂直、反向、下半平面斜向与零向量，核对内积、长度与余弦。',readout:'余弦为一说明同向，不保证向量相等或语义正确；零向量应单独解释。',boundary:'数学实验使用精确的非零归一化；Fabric 编码实现含稳定化 epsilon，本例不承诺模型输出质量。'},
] as const;
export const fabricCognitionPublications=[
  {id:'embedding',signature:'SEMANTIC LATTICE',question:'文本编码之后，如何保留输入身份并建立可比较的方向？',insight:'编码服务将输入序列转换为向量行，并逐行进行 L2 归一化。输入位置、向量行和角色须保持对应；稳定化 epsilon 可防止除零，但零向量仍没有单位方向。',observation:'比较仅查询、查询与候选、包含零向量及极小非零向量的合成编码结果，核对行数、维度与归一化。',readout:'向量行数对应编码输入，只有原长度远大于 epsilon 时归一化长度才接近一；零向量仍为零。',boundary:'固定二维合成编码值，不执行真实 BGE 模型；仅展示查询存在的输入路径。'},
  {id:'retrieval',signature:'CANDIDATE FIELD',question:'为什么 Top-K 只能在实际参与评分的候选中选取？',insight:'Fabric 对传入候选的归一化向量计算与查询的内积，按分数降序截取 Top-K。排序不增加候选，也不保证正确答案已经进入候选集合。',observation:'比较不同 K 值以及关闭评分时的返回集合，观察候选空间保持不变。',readout:'候选总数与返回评分条目数分开计数；关闭评分时不返回排名，不表示候选不存在。',boundary:'采用合成二维向量与服务一致的稳定化归一化；不调用向量数据库，也不模拟全库召回。'},
  {id:'rerank',signature:'PAIRWISE RECONSTRUCTION',question:'独立交叉编码评分是否等于服务已经重排了候选？',insight:'CrossEncoder 对每个 query-candidate pair 独立给分。Fabric 返回与输入候选顺序对应的分数数组；若调用方需要排名，必须保持身份对应并另行排序。',observation:'比较原候选顺序、交换输入顺序与同分候选，核对响应数组及调用方派生排名。',readout:'响应分数按输入位置对齐；派生排名可以改变顺序，同分处理属于调用方策略。',boundary:'使用固定合成评分，不调用真实 CrossEncoder；分数不是概率，排序采用教学稳定同分规则。'},
] as const;
export const fabricIntelligencePublications=[
  {id:'inference',signature:'COMPUTE NUCLEUS',question:'计算单元已启动，是否意味着模型已经可以提供推理？',insight:'Fabric 在计算单元的进入生命周期中装载模型，随后由远程方法调用服务。装载完成与一次推理完成是不同事实；同一已就绪实例可以复用模型。',observation:'比较首次装载、已就绪实例、装载失败与就绪后推理失败，观察装载和推理两个边界。',readout:'就绪仅表示教学装载条件成立；只有通过推理步骤才计入本例完成数。',boundary:'模拟单实例生命周期，不代表真实冷启动时延、容器分配、失败重试或服务可用性。'},
  {id:'batch-throughput',signature:'BATCH WEAVE',question:'批量编码为何既有完整批次也有最后一个不足批次？',insight:'Fabric Embedding 调用编码器时指定 batch_size=16；输入数量决定完整批和末批。批次数量、占用率和吞吐属于不同指标，实际时间还受硬件与输入长度影响。',observation:'比较 8、16、35 个输入如何分配到容量为 16 的编码批次。',readout:'批次占用率是本例输入数除以总槽位数，不等于 GPU 利用率或实测吞吐。',boundary:'展示固定批量上限的理想划分，不模拟编码器内部重排、并发、耗时或真实性能。'},
  {id:'compute-resources',signature:'RESOURCE CONSTELLATION',question:'内存配置与容器数量上限能直接预测处理能力吗？',insight:'Fabric 按不同计算单元声明内存、容器数量及可选 GPU 配置。资源声明限定部署形态，不等价于单请求消耗、请求并发数或实际吞吐。',observation:'切换 Embedding、CrossEncoder、YOLO 与序列推理的源码配置，核对内存、容器上限和 GPU 声明。',readout:'GPU 未显式声明不等于测得零 GPU 用量；配置上限不等于实时占用。',boundary:'配置取自 Fabric 源码 87c8d67 的静态声明，不查询部署平台或实时资源。'},
] as const;
export const fabricVisionPublications=[
  {id:'detection',signature:'BOUNDING FIELD',question:'检测框如何转换为位置、大小与置信度描述？',insight:'Fabric 将检测框中心坐标按图像宽高归一化，以框面积占整图面积的比例划分大小，并依据保留两位小数的返回评分划分置信度层级。空检测结果不证明画面中没有目标。',observation:'比较单框、多框与空结果，核对相对位置、面积分类及评分层级。',readout:'每条检测结果对应一个框与描述；置信度等级不是实际检测准确率。',boundary:'固定几何图形与合成检测框，不运行 YOLO，不承诺真实识别类别或质量。'},
  {id:'classification',signature:'CHANNEL PRISM',question:'输入通道一致是否意味着分类必然正确？',insight:'序列推理先核对帧通道数与模型输入通道。分类阶段选取最大模型评分对应的类别，低于配置阈值时可返回未知类别。通道匹配只是必要条件之一。',observation:'比较彩色、灰度、通道不符、低于及恰好达到教学阈值的情况，核对候选评分与输出。',readout:'通道不匹配不产生分类结果；最高评分低于设定阈值时不确认类别。',boundary:'三项评分与阈值均为合成教学输入，不代表实际 Keras 模型类别数、默认阈值或准确率。'},
  {id:'sequence-analysis',signature:'FRAME LATTICE',question:'有限采样能否完整证明连续帧之间的状态演化？',insight:'Fabric 的帧区间包含起止帧。非随机采样按照区间长度分配采样位置并取整，短区间可能产生重复帧号。采样记录不是连续状态的完整证明。',observation:'比较长区间、短区间和单帧区间，核对采样次数与不同帧数量。',readout:'采样次数可能大于独立帧数；未采样帧的类别与变化不可由本例确定。',boundary:'复现 VideoCutRange 的非随机采样公式，使用合成帧编号，不模拟真实分类、时间戳或视频解码。'},
] as const;
export const fabricIsolationPublications=[
  {id:'sandbox',signature:'CONTAINMENT SHELL',question:'一次执行完成是否意味着沙箱已经销毁？',insight:'Fabric 将 Sandbox 会话与单次执行区分。命令执行结束后，根据 auto_terminate 决定是否终止沙箱；已终止会话不能再接收新 Run。',observation:'比较保留会话、执行后终止与已终止会话的请求，观察执行和会话状态。',readout:'完成次数属于单次教学执行；会话终止与请求返回是不同事实。',boundary:'只模拟成功路径与已终止门禁，不连接 Modal，也不保证实际销毁时延或错误恢复。'},
  {id:'workspace',signature:'LOCAL COORDINATES',question:'为什么工作空间的相对路径必须与外部路径区分？',insight:'Fabric 在项目文件写入与命令工作目录准备时执行词法路径校验，文件路径校验拒绝空白、绝对路径和父级越界分量。相对路径通过校验不代表实际文件系统已安全隔离。',observation:'比较工作空间内文件、绝对路径、父级路径及空白路径类别，核对是否进入写入准备。',readout:'通过数表示词法校验结果，不是实际写入成功或运行时权限证明。',boundary:'采用抽象路径类别，不生成真实文件、执行命令或演示绕过；实际隔离需独立验证。'},
  {id:'workspace-materialization',signature:'MATERIALIZATION LAYERS',question:'声明需要工作空间物化，是否已经具备可执行的内容？',insight:'Fabric 先准备工作空间根，再按归档、仓库引用、文件的顺序处理存在的来源。准备失败会停止后续步骤；要求物化但没有具体来源时，当前实现返回，不等于内容已准备。',observation:'比较单一文件来源、多来源、根目录失败、来源准备失败及缺少来源，观察有序准备边界。',readout:'已完成来源数与请求声明分开，根目录存在不证明任何来源已经物化。',boundary:'只模拟源码控制流，来源为抽象教学输入，不访问网络、仓库、归档或真实文件系统。'},
  {id:'dependency-boundary',signature:'DEPENDENCY MEMBRANE',question:'依赖声明通过校验后，是否一定可以安装？',insight:'Fabric 的项目执行路径对依赖声明实施格式和来源限制。需要安装依赖而网络被阻断时，执行准备被拒绝；准入通过不代表软件包可信或安装成功。',observation:'比较无依赖、允许准备、网络阻断及来源不符合限制的情况。',readout:'依赖准入只说明本例门禁结论，不表示网络连接或安装成功。',boundary:'仅展示抽象策略结果，不提供依赖安装命令、真实地址或规避网络限制的方法。'},
  {id:'execution-security',signature:'EXECUTION GATE',question:'输入合法是否可以证明沙箱执行安全？',insight:'Fabric 对普通执行请求校验代码与文件的互斥、输入规模及入口参数；命令交接具有独立契约。输入门禁是纵深防御的一环，不替代实际隔离、权限和资源治理。',observation:'比较单一输入、互斥冲突、缺少输入与超出教学规模限制，观察准入结论。',readout:'准入通过仅意味着满足本例输入门禁，不证明内容可信或执行安全。',boundary:'固定合成输入和教学规模标志，不执行任何代码，不代表真实服务全部安全检查。'},
] as const;
export const fabricComputePublications=[
  {id:'compute-run',signature:'IDENTITY ORBIT',question:'同一个沙箱中的两次运行是否拥有相同身份？',insight:'Fabric 为 Run 分配独立身份，并关联 Sandbox。已有幂等映射和对应记录均存在时可复用 Run；映射缺失或记录缺失时不能据此证明历史没有执行。',observation:'比较有效映射、另一会话与记录缺失，核对身份复用和新增记录。',readout:'新增 Run 身份不等于首次外部执行；映射查询不是原子去重证明。',boundary:'仅模拟顺序查询与记录创建，不执行任务，不承诺并发幂等或 exactly-once。'},
  {id:'sync-async-run',signature:'DUAL TRAJECTORY',question:'异步请求返回时，计算是否已经完成？',insight:'同步路径等待执行结果，异步派发返回 pending 记录，后续查询可能观察 running 或终态。返回时机和执行状态必须独立。',observation:'比较同步完成、异步受理、运行中、失败及超时终态，核对状态与结果证据。',readout:'只有终态才展示本例终态结果；pending 和 running 不证明成功。',boundary:'采用合成状态快照，不模拟真实调度、派发延迟或 worker 可用性。'},
  {id:'quota',signature:'CAPACITY ENVELOPE',question:'为什么新建沙箱的存活时限必须覆盖 Run 与准备时间？',insight:'Fabric 的 start_run 检查 sandbox_timeout 至少等于 run_timeout 加 30 秒启动余量，有依赖声明时再加 120 秒。API 请求限流是另一独立门禁，并不等同于计算配额。',observation:'比较无依赖、依赖准备、余量不足及恰好满足边界，核对最小时限。',readout:'时限检查通过仅表示这一项配置关系成立，不保证实际执行会在期限内结束。',boundary:'复现 start_run 静态时限公式，不模拟请求限流、实时 CPU/内存或全局调度。'},
  {id:'result-retention',signature:'EVIDENCE VAULT',question:'执行成功后，返回文本与产物记录是否完整保留？',insight:'Fabric 分别截断 stdout 与 stderr，并保存截断标志、退出码、产物列表等结果。Run 记录保存使用 run_timeout 加一天的 TTL；列表中存在路径不保证沙箱终止后文件仍可读取。',observation:'比较完整文本、单侧截断和双侧截断，核对返回长度、截断标志与静态 TTL。',readout:'字符数是返回长度，不是全部原始输出；TTL 是保存时的设置，不是永久可访问承诺。',boundary:'使用 ASCII 合成输出长度；不读取真实产物，不模拟 TTL 刷新或外部存储。'},
  {id:'compute-recovery',signature:'RECOVERY HORIZON',question:'查询不到 Run 记录，是否可以判定执行失败？',insight:'Fabric 先通过 Run 查找映射定位记录，记录缺失会返回未找到。对 pending 或 running 记录，查询时发现 Sandbox 已终止可形成失败记录；已完成记录与沙箱状态分别观察。',observation:'比较终态记录、运行中、会话终止及记录缺失，辨认可观察事实。',readout:'未找到不是执行结果；会话终止时形成的失败记录不证明外部效果未发生。',boundary:'只模拟查找和状态核对的代表性分支，不重试真实任务或承诺无限恢复。'},
] as const;
export const fabricGatewayPublications=[
  {id:'service-topology',signature:'ROUTING CONSTELLATION',question:'接入服务收到请求后，为什么要交给不同计算单元？',insight:'Fabric 的 FastAPI 接入服务与计算单元分开部署。路由根据接口语义选择远程计算类；序列预测还根据输入通道选择相应模型。接入成功不意味着计算已经完成。',observation:'比较编码、交叉评分、目标检测与彩色、灰度序列预测的调用目标，核对接口与响应形式。',readout:'高亮连线仅表示静态调用方向，不表示实时流量、成功率或服务存活。',boundary:'依据源码 87c8d67 的路由映射；展示逻辑计算单元，不暴露部署地址，也不调用真实服务。'},
  {id:'request-contract',signature:'CONTRACT PRISM',question:'请求具有正确结构，是否就会得到完整计算结果？',insight:'编码路由要求查询和候选至少有一类有效输入；交叉评分需要查询与非空候选列表。序列预测依据通道选择远程生成器，以事件流交付。输入条件与响应形式相互独立。',observation:'比较有效编码、空编码输入、缺少评分候选以及受支持的序列通道，辨认调用门禁和响应形式。',readout:'允许调用只表示本例所选输入条件满足；结构化响应或事件流是接口契约，并非实际结果已返回。',boundary:'仅复现代表性路由分支，不覆盖全部请求验证、异常处理、模型输出或真实流式网络。'},
  {id:'request-admission',signature:'ADMISSION MEMBRANE',question:'鉴权通过是否意味着请求一定能够进入计算服务？',insight:'Fabric 鉴权与请求限流分别判断。限流中间件依据令牌桶返回值决定放行；不足时比较单次等待与允许等待，选择等待或 429 拒绝。请求准入与模型执行是不同事实。',observation:'比较鉴权不通过、令牌可用、允许等待及等待超限，核对独立门禁和当前准入结果。',readout:'等待表示尚未准入，不承诺后续成功；通过门禁也不是计算完成。',boundary:'使用抽象鉴权结论与合成限流参数，不展示凭据、真实策略、访问方式或绕过方法；逻辑合取不代表实际中间件执行顺序。'},
] as const;
export const fabricPublications=[...fabricGatewayPublications,...fabricGeometryPublications,...fabricCognitionPublications,...fabricIntelligencePublications,...fabricVisionPublications,...fabricIsolationPublications,...fabricComputePublications] as const;
export type PublishedChapter=typeof appserverPublications[number]|typeof fabricPublications[number]|typeof aetherPublications[number];
export function publishedChapters(world:ProductSlug):readonly PublishedChapter[]{return world==='appserver'?appserverPublications:world==='fabric'?fabricPublications:world==='aether'?aetherPublications:[];}
const domains={
  'system-boundaries':'genesis','domain-model':'genesis','intent-identity':'genesis',
  'durable-turn':'lifecycle','state-machine':'lifecycle','terminal-gate':'lifecycle',
  'durable-queue':'orchestration','input-interrupt':'orchestration','worker-scheduling':'orchestration',
  cas:'authority',lease:'authority',fencing:'authority',
  transaction:'persistence',checkpoint:'persistence',outbox:'persistence',
  'tool-lifecycle':'causality','approval-lifecycle':'causality','effect-ledger':'causality',
  'event-replay':'continuum','context-compaction':'continuum','provider-stream':'continuum',
  failover:'eternity',reconciliation:'eternity',observability:'eternity',
} as const satisfies Record<typeof appserverPublications[number]['id'],string>;
const fabricDomains={'service-topology':'gateway','request-contract':'gateway','request-admission':'gateway','vector-representation':'geometry','high-dimensions':'geometry',similarity:'geometry',embedding:'cognition',retrieval:'cognition',rerank:'cognition',inference:'intelligence','batch-throughput':'intelligence','compute-resources':'intelligence',detection:'vision',classification:'vision','sequence-analysis':'vision',sandbox:'isolation',workspace:'isolation','workspace-materialization':'isolation','dependency-boundary':'isolation','execution-security':'isolation','compute-run':'compute','sync-async-run':'compute',quota:'compute','result-retention':'compute','compute-recovery':'compute'} as const satisfies Record<typeof fabricPublications[number]['id'],string>;
const aetherDomains={'hybrid-topology':'constellation','node-identity':'constellation','device-discovery':'constellation',android:'connection',ios:'connection','connection-lifecycle':'connection',encoding:'signal',streaming:'signal',congestion:'signal','remote-control':'control','ui-automation':'control','device-lease':'control','device-pool':'scheduling','parallel-scheduling':'scheduling',requeue:'scheduling','app-installation':'execution','automation-jobs':'execution','ai-mcp':'execution',timeline:'evidence','execution-evidence':'evidence','pending-recovery':'evidence','account-permissions':'governance','node-upgrades':'governance','migration-rollback':'governance'} as const satisfies Record<typeof aetherPublications[number]['id'],string>;
const domainRegistry={appserver:domains,fabric:fabricDomains,aether:aetherDomains} as const;
export function publishedDomain(world:ProductSlug,id:string){
  const map:Readonly<Record<string,string>>|undefined=world==='appserver'||world==='fabric'||world==='aether'?domainRegistry[world]:undefined;
  return map&&Object.hasOwn(map,id)?map[id]:undefined;
}
export function publishedDomainRoutes(){
  return (['aether','fabric','appserver'] as const).flatMap(world=>[...new Set(Object.values(domainRegistry[world]))].map(domain=>({world,domain,href:'/microcosm/'+world+'/knowledge/'+domain+'/'})));
}
export function publishedChapterHref(world:ProductSlug,id:string){
  const domain=publishedDomain(world,id);
  return domain?'/microcosm/'+world+'/knowledge/'+domain+'/#chapter-'+id:undefined;
}
