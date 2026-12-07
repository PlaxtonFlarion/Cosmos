import {getDomains} from './knowledge-plan.ts';
import {publishedChapters,publishedChapterHref,publishedDomain,type appserverPublications,type fabricPublications} from './knowledge-publications.ts';
import type {ProductSlug} from './microcosm-schema.ts';

/** 导航只依据真实发布记录，顺序来自知识规划；几何位置仅供阅读导航。 */
export function knowledgeNavigation(world:ProductSlug){
  const entries=publishedChapters(world);
  return getDomains(world).flatMap(([id,title,planned])=>{
    const chapters=planned.flatMap(([chapter,title])=>{
      const published=entries.find(p=>p.id===chapter);
      const href=publishedChapterHref(world,chapter);
      return published&&href&&publishedDomain(world,chapter)===id?[{id:chapter,title,href,question:published.question}]:[];
    });
    return chapters.length?[{id,title,href:'/microcosm/'+world+'/knowledge/'+id+'/',chapters}]:[];
  });
}
export function chapterTrail(world:ProductSlug,id:string){
  const domains=knowledgeNavigation(world);
  const chapters=domains.flatMap(d=>d.chapters.map(c=>({...c,domain:d.id,domainTitle:d.title})));
  const index=chapters.findIndex(c=>c.id===id);
  if(index<0)throw new Error('未发布章节：'+world+'/'+id);
  return {current:chapters[index],previous:chapters[index-1],next:chapters[index+1],ordinal:index+1,total:chapters.length};
}
/** 八个焦域顺时针围绕中心，3×3 网格适配窄屏及键盘顺序。 */
export const orderOrbit=[
  [1,2],[1,3],[2,3],[3,3],[3,2],[3,1],[2,1],[1,1],
] as const;

type PublishedId=typeof appserverPublications[number]['id'];
type Connection=readonly [target:PublishedId,direction:'回看'|'延伸',reason:string];
// 教学阅读关联，不表示运行时依赖或必须按顺序学习。每章固定两个语义入口。
const appserverConnections={
  'system-boundaries':[['domain-model','延伸','从事实归属到一致性边界'],['durable-turn','延伸','从运行时权威到持久轮次']],
  'domain-model':[['system-boundaries','回看','事实确认权属于哪个域'],['terminal-gate','延伸','用执行门保护会话不变量']],
  'intent-identity':[['domain-model','回看','命令身份的作用域'],['input-interrupt','延伸','稳定身份与冻结控制目标']],
  'durable-turn':[['intent-identity','回看','重连时复用原任务身份'],['event-replay','延伸','按原身份恢复观察']],
  'state-machine':[['durable-turn','回看','轮次生命周期独立于连接'],['terminal-gate','延伸','终态确认与执行权释放']],
  'terminal-gate':[['state-machine','回看','中断请求与终态迁移'],['worker-scheduling','延伸','会话不变量与资源分配']],
  'durable-queue':[['terminal-gate','回看','领取队首的执行权条件'],['worker-scheduling','延伸','持久队列进入有限调度']],
  'input-interrupt':[['intent-identity','回看','同一身份不得改写目标'],['approval-lifecycle','延伸','冻结载荷与授权范围']],
  'worker-scheduling':[['durable-queue','回看','从持久队首领取任务'],['lease','延伸','执行权的时间边界']],
  cas:[['worker-scheduling','回看','区分资源领取与会话占用'],['lease','延伸','版本校验与时间授权']],
  lease:[['cas','回看','原子竞争当前权威版本'],['failover','延伸','到期后的执行者接管']],
  fencing:[['lease','回看','租约不能阻止旧请求'],['failover','延伸','新权威与旧请求隔离']],
  transaction:[['intent-identity','回看','稳定操作身份与重复提交'],['outbox','延伸','本地提交到跨边界发布']],
  checkpoint:[['transaction','回看','内部结果与游标原子提交'],['failover','延伸','接管后恢复持久进度']],
  outbox:[['transaction','回看','业务与待发布消息共同落盘'],['effect-ledger','延伸','确认丢失与重复效果']],
  'tool-lifecycle':[['transaction','回看','本地持久化与外部执行分离'],['effect-ledger','延伸','未知效果的可信核对']],
  'approval-lifecycle':[['intent-identity','回看','冻结调用身份与载荷'],['effect-ledger','延伸','授权消费不等于效果确认']],
  'effect-ledger':[['tool-lifecycle','回看','准备记录与外部效果分离'],['reconciliation','延伸','依据权威证据恢复未知结果']],
  'event-replay':[['durable-turn','回看','观察连接与执行生命周期'],['observability','延伸','重复观察与权威完成证据']],
  'context-compaction':[['checkpoint','回看','保护可恢复的持久事实'],['provider-stream','延伸','预算限制下的独立尝试']],
  'provider-stream':[['context-compaction','回看','输入和输出的预算边界'],['reconciliation','延伸','未决效果阻止盲目重试']],
  failover:[['fencing','回看','旧请求与接收端权威'],['reconciliation','延伸','接管后的未决结果核对']],
  reconciliation:[['effect-ledger','回看','账本与外部真值的差异'],['observability','延伸','辨认可复核的权威确认']],
  observability:[['event-replay','回看','事件去重不是重新执行'],['reconciliation','回看','完成事实须有权威依据']],
} as const satisfies Record<PublishedId,readonly [Connection,Connection]>;

const fabricConnections={
  'service-topology':[['request-contract','延伸','接口选择之后核对输入与响应契约'],['compute-resources','延伸','从逻辑调用到静态计算资源声明']],
  'request-contract':[['service-topology','回看','调用目标与响应边界'],['request-admission','延伸','结构正确之外仍有准入条件']],
  'request-admission':[['request-contract','回看','输入契约与准入判断独立'],['vector-representation','延伸','进入认知计算的数学基础']],
  'vector-representation':[['high-dimensions','延伸','从分量到空间投影'],['similarity','延伸','从向量长度到方向评分']],
  'high-dimensions':[['vector-representation','回看','有序分量与向量身份'],['similarity','延伸','完整空间中的方向关系']],
  similarity:[['vector-representation','回看','向量长度和方向'],['embedding','延伸','实际编码中的稳定化归一化']],
  embedding:[['similarity','回看','从单位方向理解评分'],['retrieval','延伸','编码向量进入候选评分']],
  retrieval:[['embedding','回看','输入身份与向量行'],['rerank','延伸','向量评分与交叉编码评分分离']],
  rerank:[['retrieval','回看','候选集合与排名边界'],['inference','延伸','评分依赖已装载的计算单元']],
  inference:[['embedding','回看','编码方法与模型生命周期'],['compute-resources','延伸','实例配置与就绪边界']],
  'batch-throughput':[['embedding','回看','编码输入与批次划分'],['compute-resources','延伸','批量槽位与资源声明不同']],
  'compute-resources':[['inference','回看','实例就绪不等于请求完成'],['detection','延伸','资源配置与实际检测结果分离']],
  detection:[['compute-resources','回看','检测单元的资源声明'],['classification','延伸','检测框与类别评分的不同语义']],
  classification:[['inference','回看','模型装载与输入门禁'],['sequence-analysis','延伸','从单帧分类到有限采样']],
  'sequence-analysis':[['classification','回看','预测标签不等于真实阶段'],['sandbox','延伸','从计算过程到独立执行边界']],
  sandbox:[['compute-resources','回看','配置与实例生命周期分离'],['workspace','延伸','沙箱内部的文件边界']],
  workspace:[['sandbox','回看','会话与文件空间'],['workspace-materialization','延伸','从相对路径到来源准备']],
  'workspace-materialization':[['workspace','回看','文件与工作目录约束'],['dependency-boundary','延伸','物化之后的依赖准备门禁']],
  'dependency-boundary':[['workspace-materialization','回看','来源准备不等于依赖安装'],['execution-security','延伸','准入通过不等于执行安全']],
  'execution-security':[['dependency-boundary','回看','网络与依赖策略属于独立门禁'],['compute-run','延伸','准入之后建立独立运行身份']],
  'compute-run':[['sandbox','回看','会话与运行身份分离'],['sync-async-run','延伸','身份跨越异步状态']],
  'sync-async-run':[['compute-run','回看','同一运行身份贯穿观察'],['result-retention','延伸','终态结果与返回证据']],
  quota:[['dependency-boundary','回看','依赖准备影响启动余量'],['result-retention','延伸','运行时限与留存时限不同']],
  'result-retention':[['quota','回看','从执行时限到记录 TTL'],['compute-recovery','延伸','留存记录与可恢复事实']],
  'compute-recovery':[['compute-run','回看','记录缺失不证明从未执行'],['result-retention','回看','结果与产物证据边界']],
} as const satisfies Record<typeof fabricPublications[number]['id'],readonly [readonly [typeof fabricPublications[number]['id'],'回看'|'延伸',string],readonly [typeof fabricPublications[number]['id'],'回看'|'延伸',string]]>;
const aetherConnections={
 'hybrid-topology':[['node-identity','延伸','从连接拓扑到稳定节点身份'],['device-discovery','延伸','从节点连接到有效设备清单']],
 'node-identity':[['hybrid-topology','回看','身份绑定所属中心'],['device-discovery','延伸','稳定驱动身份与发现轮次']],
 'device-discovery':[['hybrid-topology','回看','清单不等于控制就绪'],['connection-lifecycle','延伸','清单提交后进入连接生命周期']],
 android:[['device-discovery','回看','驱动发现与控制候选分离'],['ios','延伸','比较另一平台的就绪证据']],
 ios:[['android','回看','两平台共用 Appium 控制边界'],['connection-lifecycle','延伸','有效快照进入连接清单']],
 'connection-lifecycle':[['hybrid-topology','回看','在线与清单就绪不是同一事实'],['streaming','延伸','连接之外的独立媒体通路']],
 encoding:[['connection-lifecycle','回看','新连接重新建立观察边界'],['streaming','延伸','解码门禁与传输模式选择']],
 streaming:[['encoding','回看','传输选择不代表帧已呈现'],['congestion','延伸','有限缓冲与恢复边界']],
 congestion:[['encoding','回看','参考帧和独立帧处理不同'],['remote-control','延伸','媒体压力不改变动作权威']],
 'remote-control':[['connection-lifecycle','回看','命令就绪与动作派发不同'],['device-lease','延伸','等待期间核对独占权威']],
 'ui-automation':[['remote-control','回看','各入口共享控制边界'],['device-lease','延伸','未知写操作与会话清理']],
 'device-lease':[['remote-control','回看','动作门禁依赖有效租约'],['device-pool','延伸','从独占控制权到资源选择']],
 'device-pool':[['device-lease','回看','候选不能替代独占租约'],['parallel-scheduling','延伸','设备选择与 Worker 容量']],
 'parallel-scheduling':[['device-pool','回看','候选选择与临时预留'],['requeue','延伸','领取前竞争与持久状态']],
 requeue:[['parallel-scheduling','回看','领取前后故障边界'],['automation-jobs','延伸','从故障状态到持久步骤报告']],
 'app-installation':[['device-lease','回看','安装通过设备独占控制'],['automation-jobs','延伸','安装也是持久任务']],
 'automation-jobs':[['parallel-scheduling','回看','领取后才能运行步骤'],['ai-mcp','延伸','工具调用与执行事实分离']],
 'ai-mcp':[['remote-control','回看','业务处理器仍需设备控制权'],['execution-evidence','延伸','工具响应与持久证据分离']],
 timeline:[['streaming','回看','媒体与事件观察各自具有边界'],['execution-evidence','延伸','观察摘要与证据投影']],
 'execution-evidence':[['automation-jobs','回看','有序步骤是投影前提'],['pending-recovery','延伸','缺失事实与未知效果']],
 'pending-recovery':[['device-lease','回看','旧代次隔离不等于当前授权'],['migration-rollback','延伸','未知效果与未决部署的边界']],
 'account-permissions':[['ai-mcp','回看','工具调用必须确认主体'],['device-lease','回看','角色与租约归属分离']],
 'node-upgrades':[['parallel-scheduling','回看','排空与设备分配互斥'],['migration-rollback','延伸','程序切换与版本恢复']],
 'migration-rollback':[['node-upgrades','回看','不同层级的版本切换'],['pending-recovery','回看','未知结果禁止盲目重放']],
} as const;
export function knowledgeConnections(world:ProductSlug,id:string){
  const map:Readonly<Record<string,readonly (readonly [string,'回看'|'延伸',string])[]>>|undefined=world==='appserver'?appserverConnections:world==='fabric'?fabricConnections:world==='aether'?aetherConnections:undefined;
  if(!map||!Object.hasOwn(map,id))return [];
  const chapters=knowledgeNavigation(world).flatMap(domain=>domain.chapters);
  return map[id].map(([target,direction,reason])=>{
    const chapter=chapters.find(c=>c.id===target);
    if(!chapter)throw new Error('关联章节未发布：'+world+'/'+target);
    return {...chapter,direction,reason};
  });
}
