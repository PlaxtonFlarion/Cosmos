import type { ProductSlug } from './microcosm-schema.ts';
import { publishedChapters, publishedChapterHref } from './knowledge-publications.ts';
import { knowledgeHref, getKnowledgeWorld } from './knowledge-worlds.ts';

/** 规划不是发布事实。seed 仅标识可以复用的旧导读，不表示独立新章已经完成。 */
export type PlannedChapter=readonly [id:string,title:string,seed?:string];
export type KnowledgeDomain=readonly [id:string,title:string,chapters:readonly PlannedChapter[]];
export const knowledgePlan={
  appserver:[
    ['genesis','Genesis · 创生',[['system-boundaries','系统边界'],['domain-model','领域模型'],['intent-identity','任务身份','identity']]],
    ['lifecycle','Lifecycle · 生命周期',[['durable-turn','Durable Turn'],['state-machine','状态机','state'],['terminal-gate','终态与执行门']]],
    ['orchestration','Orchestration · 编排',[['durable-queue','持久队列'],['input-interrupt','输入与中断'],['worker-scheduling','Worker 调度']]],
    ['authority','Authority · 权威',[['cas','CAS 版本竞争','authority'],['lease','Lease 时间授权','authority'],['fencing','Fencing 权威屏障','authority']]],
    ['persistence','Persistence · 持久',[['transaction','数据库事务','effect'],['checkpoint','检查点'],['outbox','Outbox','effect']]],
    ['causality','Causality · 因果',[['tool-lifecycle','工具调用生命周期'],['approval-lifecycle','审批生命周期'],['effect-ledger','Effect Ledger','effect']]],
    ['continuum','Continuum · 连续性',[['event-replay','事件流与回放'],['context-compaction','上下文预算与压缩'],['provider-stream','模型流式传输与重试']]],
    ['eternity','Eternity · 永续',[['failover','故障接管','recovery'],['reconciliation','Reconciliation','recovery'],['observability','可观测性与可靠性边界']]],
  ],
  // Fabric 按真实 API、计算服务及 Sandbox 执行边界组织；原有章节 ID 与导读锚点保持稳定。
  fabric:[
    ['gateway','Gateway · 接入边界',[['service-topology','API 与计算单元'],['request-contract','输入契约与响应'],['request-admission','认证与请求准入']]],
    ['geometry','Geometry · 几何',[['vector-representation','向量表示','representation'],['high-dimensions','高维空间','representation'],['similarity','距离与相似度','similarity']]],
    ['cognition','Cognition · 认知计算',[['embedding','Embedding'],['retrieval','候选评分与 Top-K','selection'],['rerank','Rerank']]],
    ['intelligence','Intelligence · 模型计算',[['inference','模型装载与推理'],['batch-throughput','批处理与吞吐'],['compute-resources','计算资源配置','budget']]],
    ['vision','Vision · 视觉计算',[['detection','目标检测'],['classification','视觉分类'],['sequence-analysis','序列分析']]],
    ['isolation','Isolation · 隔离',[['sandbox','Sandbox 生命周期','isolation'],['workspace','文件与工作空间'],['workspace-materialization','工作空间物化'],['dependency-boundary','依赖与网络边界'],['execution-security','执行安全','isolation']]],
    ['compute','Compute · 计算秩序',[['compute-run','Compute Run'],['sync-async-run','同步与异步执行'],['quota','请求与执行资源限制','budget'],['result-retention','结果、产物与留存'],['compute-recovery','计算结果与恢复']]],
  ],
  aether:[
    ['constellation','Constellation · 星群',[['hybrid-topology','混合云拓扑'],['node-identity','节点身份','discovery'],['device-discovery','设备发现','discovery']]],
    ['connection','Connection · 连接',[['android','Android 接入'],['ios','iOS 接入'],['connection-lifecycle','连接生命周期','connection']]],
    ['signal','Signal · 信号',[['encoding','视频编码'],['streaming','实时流传输','connection'],['congestion','延迟与拥塞']]],
    ['control','Control · 控制',[['remote-control','远程操作','connection'],['ui-automation','UI 自动化'],['device-lease','会话与独占租约']]],
    ['scheduling','Scheduling · 调度',[['device-pool','设备资源池','capacity'],['parallel-scheduling','并行调度','capacity'],['requeue','故障回队','dispatch']]],
    ['execution','Execution · 执行',[['app-installation','应用安装'],['automation-jobs','自动化任务'],['ai-mcp','AI 与 MCP']]],
    ['evidence','Evidence · 证据',[['timeline','日志与时间线','evidence'],['execution-evidence','执行证据','evidence'],['pending-recovery','未决操作恢复','evidence']]],
    ['governance','Governance · 治理',[['account-permissions','账号与权限'],['node-upgrades','节点升级'],['migration-rollback','迁移与回滚']]],
  ],
  mind:[
    ['intent','Intent · 意图',[['user-input','用户输入','intent'],['context-building','上下文构建','intent'],['command-freeze','Command 冻结']]],
    ['cognition','Cognition · 认知',[['model-provider','模型与 Provider'],['context-budget','上下文预算'],['result-interpretation','结果解释','feedback']]],
    ['runtime','Runtime · 运行时',[['agent-harness','Agent Harness'],['local-session-run','本地 Session 与 Run'],['subagent','Subagent']]],
    ['capability','Capability · 能力',[['native-tools','原生工具','proposal'],['mcp','MCP','proposal'],['extension','能力扩展']]],
    ['orchestration','Orchestration · 编排',[['skills','Skills'],['hooks','Hooks'],['multi-step','多步骤工具任务']]],
    ['trust','Trust · 信任',[['sandbox','Sandbox','policy'],['approval','审批机制','policy'],['data-boundary','工具与数据边界','policy']]],
    ['action','Action · 行动',[['coding','原生 Coding'],['computer-use','Computer Use'],['external-effects','外部工具效果','effect']]],
    ['perception','Perception · 感知',[['stream-events','流式事件'],['state-reduction','状态归约'],['terminal-ui','终端交互与呈现']]],
    ['continuity','Continuity · 连续性',[['subscription','远端订阅'],['attach-replay','Attach 与 Replay'],['local-recovery','本地恢复与证据','effect']]],
  ],
  memrix:[
    ['observation','Observation · 观测',[['sampling','采样原理','signal'],['target-process','目标进程'],['measurement-error','观察误差','signal']]],
    ['memory','Memory · 内存',[['memory-metrics','RSS / PSS / USS'],['allocation','分配与释放','allocation'],['leak-cache','泄漏与缓存','diagnosis']]],
    ['spectrum','Spectrum · 光谱',[['io','I/O 行为'],['perfetto','Perfetto 时序'],['fps-jank','FPS 与 Jank']]],
    ['analysis','Analysis · 分析',[['baseline','基线与趋势','baseline'],['trend-fitting','拟合与波动','diagnosis'],['foreground-background','前后台阶段分析']]],
    ['evaluation','Evaluation · 评价',[['performance-score','性能评分'],['quality-gate','质量准出标准'],['evidence-report','证据与报告','report']]],
  ],
  framix:[
    ['chronos','Chronos · 时间',[['timestamp','时钟与时间戳','clock'],['frame-rate','帧率与时间基准','sequence'],['measurement-error','测量误差','gap']]],
    ['optics','Optics · 光学',[['decode','视频解码与抽帧','sequence'],['crop-scale','裁剪与缩放'],['visual-features','灰度与视觉特征']]],
    ['perception','Perception · 感知',[['frame-difference','画面差异'],['keyframes','关键帧识别'],['event-localization','视觉事件定位','event']]],
    ['learning','Learning · 学习',[['clustering','样本聚类'],['annotation','数据标注'],['training','模型训练与分类']]],
    ['measurement','Measurement · 测量',[['startup','启动耗时'],['navigation','页面切换耗时'],['operation-latency','功能执行耗时']]],
    ['reconstruction','Reconstruction · 重构',[['batch-video','批量视频任务'],['sequence-compare','序列聚合与对照','comparison'],['evidence-report','证据报告','comparison']]],
  ],
} as const satisfies Record<ProductSlug,readonly KnowledgeDomain[]>;
export type KnowledgeAddress=readonly [world:ProductSlug,chapter:string];
type Concept=Readonly<{id:string;title:string;owner:KnowledgeAddress;applications:readonly KnowledgeAddress[];boundary:string}>;
/** 一个原理有一个教学主讲节点；应用关系不是仓库依赖或集成承诺。 */
export const knowledgeConcepts=[
  {id:'identity',title:'稳定身份',owner:['appserver','intent-identity'],applications:[['mind','local-session-run'],['aether','node-identity'],['fabric','compute-run']],boundary:'各运行域各自拥有身份，不复用跨域运行 ID。'},
  {id:'authority',title:'临时权威与隔离旧执行者',owner:['appserver','lease'],applications:[['aether','device-lease']],boundary:'设备占用与任务执行是不同权威域；应用仍须明确资源端校验。'},
  {id:'effect',title:'外部效果与未知结果',owner:['appserver','effect-ledger'],applications:[['mind','external-effects'],['aether','pending-recovery'],['fabric','compute-recovery']],boundary:'相同原理不等于共享账本或共享状态机。'},
  {id:'recovery',title:'权威证据与恢复',owner:['appserver','reconciliation'],applications:[['mind','local-recovery'],['aether','pending-recovery']],boundary:'恢复各自的事实，不用展示或超时替代权威结果。'},
  {id:'replay',title:'事件回放与执行分离',owner:['appserver','event-replay'],applications:[['mind','attach-replay'],['aether','timeline']],boundary:'重新观察证据不代表重新执行。'},
  {id:'sandbox',title:'计算隔离',owner:['fabric','sandbox'],applications:[['mind','sandbox']],boundary:'计算隔离与用户审批是两种独立的控制。'},
  {id:'capacity',title:'有限资源与容量',owner:['fabric','compute-resources'],applications:[['aether','device-pool'],['appserver','worker-scheduling']],boundary:'资源池的容量、租约及任务队列不可直接等同。'},
  {id:'vision',title:'视觉特征与分类',owner:['fabric','classification'],applications:[['framix','training']],boundary:'特征与分类的正确性需要独立验证，不宣称实际模型相同。'},
  {id:'sampling',title:'观测采样与误差',owner:['memrix','sampling'],applications:[['framix','measurement-error'],['aether','congestion']],boundary:'采样条件决定可见信息，观测误差不能当成执行事实。'},
  {id:'timing',title:'时间基准与视觉事件',owner:['framix','timestamp'],applications:[['memrix','perfetto'],['aether','timeline']],boundary:'跨时钟与跨设备证据需校准，不假设天然同步。'},
  {id:'report',title:'可复核证据与报告',owner:['memrix','evidence-report'],applications:[['framix','evidence-report'],['aether','execution-evidence']],boundary:'指标口径和来源必须可追溯，报告不是权威执行回执。'},
  {id:'permission',title:'意图与执行授权分离',owner:['mind','approval'],applications:[['appserver','approval-lifecycle'],['aether','account-permissions'],['fabric','execution-security']],boundary:'各层检查其权限范围，不把上游意图当作下游许可。'},
] as const satisfies readonly Concept[];
export function getDomains(world:ProductSlug):readonly KnowledgeDomain[]{return knowledgePlan[world];}
export function getPlanChapter([world,id]:KnowledgeAddress){
  for(const [domain,,chapters] of getDomains(world)){
    const chapter=chapters.find(c=>c[0]===id);
    if(chapter)return {world,domain,id:chapter[0],title:chapter[1],seed:chapter[2]};
  }
  throw new Error('未知规划章节：'+world+'/'+id);
}
/** 仅已有导读可产生链接；待建设主题不创建空路由。 */
export function plannedSeedHref(address:KnowledgeAddress){
  const chapter=getPlanChapter(address);
  return chapter.seed?knowledgeHref(chapter.world,chapter.seed):undefined;
}
export function plannedChapterHref(address:KnowledgeAddress){
  const chapter=getPlanChapter(address);
  return publishedChapterHref(chapter.world,chapter.id)??plannedSeedHref(address);
}
export function planSummary(world:ProductSlug){
  const domains=getDomains(world);
  const chapters=domains.flatMap(d=>d[2]);
  return {domains:domains.length,chapters:chapters.length,readable:getKnowledgeWorld(world).chapters.length,seeded:chapters.filter(c=>c[2]).length,published:publishedChapters(world).length};
}
export function conceptsFor(world:ProductSlug):readonly Concept[]{
  return knowledgeConcepts.filter(c=>c.owner[0]===world||c.applications.some(a=>a[0]===world));
}
