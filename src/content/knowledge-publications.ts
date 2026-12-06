import type { ProductSlug } from './microcosm-schema.ts';

/** 独立章节实际存在才登记。与旧导读、长期规划及运行时模型分离。 */
export const genesisChapters=[
  {id:'system-boundaries',signature:'BOUNDARIES',question:'谁有资格宣布一个事实？',insight:'客户端拥有本地意图与展示，持久运行时拥有远端生命周期，计算平面拥有计算结果。命令可以跨域，事实所有权不能随调用转移。',boundary:'本图只表达公开跨系统职责和通用权威原则，不展示私有部署、接口或数据。'},
  {id:'domain-model',signature:'AGGREGATE',question:'哪些规则必须在同一聚合中保持一致？',insight:'聚合不是数据库表的别名。以会话内执行门为例，接受新轮次与占用执行权必须在一致性边界内完成；跨聚合的工具效果需要独立证据。',boundary:'聚合边界随业务不变量而定，不意味着所有数据都应进入单个事务。'},
  {id:'intent-identity',signature:'IDENTITY',question:'重复提交何时属于同一个命令？',insight:'幂等身份至少需要适当作用域、稳定键与冻结载荷。相同身份和载荷返回已有事实；同键不同载荷应拒绝，而不是覆盖旧意图。',boundary:'命令去重不能自动保证外部副作用只发生一次。'},
  {id:'durable-turn',signature:'DURABLE TURN',question:'连接断开，任务是否停止？',insight:'远端生命周期与观察连接分离。持久运行时接受并记录命令后，客户端重连应观察同一身份，而非重新创建任务。',boundary:'教学假设持久记录可读取；实际执行接管还需要租约、检查点与效果核对。'},
  {id:'state-machine',signature:'STATE TRANSITION',question:'状态可以任意跳转吗？',insight:'显式状态迁移规则拒绝不合法的命令；请求取消与确认终态分别建模。状态字段不是外部效果证据。',boundary:'以下状态机为简化教学模型，不是产品真实协议或完整状态集合。'},
  {id:'terminal-gate',signature:'TERMINAL GATE',question:'为什么收到中断确认也不能启动下一轮？',insight:'执行门保护同一会话的运行不变量。中断是控制意图，必须等到权威终态确认才释放门；断开观察连接不能替代终态。',boundary:'本例只允许单会话一轮执行；不同会话的并行和实际停止条件由具体契约定义。'},
  {id:'durable-queue',signature:'DURABLE QUEUE',question:'已排队的任务怎样穿过进程重启？',insight:'持久队列保存顺序和命令身份；重启后从持久事实恢复队列。启动队首与占用执行门须原子完成，不能因重复唤醒多启动一轮。',boundary:'本例采用单会话 FIFO；生产系统仍需公平性、取消、容量限制及失败恢复策略。'},
] as const;
export type GenesisId=typeof genesisChapters[number]['id'];
export function publishedChapters(world:ProductSlug){return world==='appserver'?genesisChapters:[];}
export function publishedChapterHref(world:ProductSlug,id:string){
  return publishedChapters(world).some(c=>c.id===id)?'/microcosm/'+world+'/#chapter-'+id:undefined;
}
