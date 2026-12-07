/** Fabric 87c8d67 的 Run/Store/Facade 合成证据；不执行任务或访问实际缓存。 */
type Metrics=readonly [string,string,string];
type NodeState='done'|'waiting'|'blocked'|'unknown';
type Node=Readonly<{label:string;state:NodeState;value:string}>;
type Evidence=Readonly<{id:string;choice:string;result:string;note:string;labels:Metrics;values:Metrics}>;
type RouteCase=Evidence&Readonly<{kind:'route';nodes:readonly Node[]}>;
type LimitCase=Evidence&Readonly<{kind:'limit';run:number;buffer:number;dependency:number;available:number;minimum:number;allowed:boolean}>;
type RetentionCase=Evidence&Readonly<{kind:'retention';stdout:number;stderr:number;limit:number;returned:readonly [number,number];truncated:readonly [boolean,boolean];ttl:number}>;
export type ComputeCase=RouteCase|LimitCase|RetentionCase;
const node=(label:string,state:NodeState,value:string):Node=>({label,state,value});
export function resolveIdentity(sameSession:boolean,mapping:boolean,record:boolean){
 const reused=sameSession&&mapping&&record;
 return {reused,newRecords:reused?0:1,run:reused?'R1':'R2'} as const;
}
function identity(id:string,choice:string,same:boolean,mapping:boolean,record:boolean):RouteCase{
 const m=resolveIdentity(same,mapping,record);
 return {kind:'route',id,choice,result:m.reused?'复用 R1':'建立新身份 R2',note:'只模拟顺序查找；未复用旧记录不证明历史没有执行，也不提供并发去重保证。',labels:['会话身份','返回 Run','新增记录'],values:[same?'S1':'S2',m.run,String(m.newRecords)],nodes:[node('会话','done',same?'S1':'S2'),node('映射',same&&mapping?'done':'unknown',same&&mapping?'存在':'无匹配'),node('记录',same&&mapping&&record?'done':'unknown',same&&mapping&&record?'R1':'缺失'),node('返回','done',m.run)]};
}
type RunStatus='pending'|'running'|'succeeded'|'failed'|'timed_out';
function delivery(id:string,choice:string,mode:'sync'|'async',status:RunStatus):RouteCase{
 const terminal=status==='succeeded'||status==='failed'||status==='timed_out';
 const blocked=status==='failed'||status==='timed_out';
 const terminalLabel=status==='timed_out'?'超时':status==='failed'?'失败':'成功';
 return {kind:'route',id,choice,result:status==='pending'?'受理 · 待执行':status==='running'?'运行中':terminalLabel+'终态',note:'同步正常返回等待终态；异步受理先返回 pending。后续观察使用同一教学 Run 身份，终态不代表会话已经销毁。',labels:['交付模式','运行状态','终态结果'],values:[mode,status,terminal?'存在':'未产生'],nodes:[node('受理','done','R1'),node('执行',status==='pending'||status==='running'?'waiting':blocked?'blocked':'done',status==='pending'?'待执行':status==='running'?'运行中':blocked?terminalLabel:'完成'),node('观察','done',mode==='sync'?'同步':'异步'),node('终态',terminal?(blocked?'blocked':'done'):'waiting',terminal?terminalLabel:'未产生')]};
}
export function minimumSandboxTimeout(run:number,requirements:boolean){return run+30+(requirements?120:0);}
function limit(id:string,choice:string,run:number,requirements:boolean,available:number):LimitCase{
 const minimum=minimumSandboxTimeout(run,requirements),allowed=available>=minimum;
 return {kind:'limit',id,choice,run,buffer:30,dependency:requirements?120:0,available,minimum,allowed,result:allowed?'满足时限关系':'存活时限不足',note:'仅复现 start_run 的最小时限检查：运行时限 + 30 秒启动余量，声明依赖时额外加 120 秒。并非真实运行耗时。',labels:['最小时限','配置时限','时限门禁'],values:[minimum+' s',available+' s',allowed?'通过':'拒绝']};
}
export function outputSlice(length:number,limit:number){
 return {returned:Math.min(length,limit),truncated:length>limit};
}
export function runRetention(timeout:number){return timeout+86400;}
function retention(id:string,choice:string,stdout:number,stderr:number):RetentionCase{
 const limit=256,a=outputSlice(stdout,limit),b=outputSlice(stderr,limit),ttl=runRetention(60);
 return {kind:'retention',id,choice,stdout,stderr,limit,returned:[a.returned,b.returned],truncated:[a.truncated,b.truncated],ttl,result:a.truncated||b.truncated?'存在输出截断':'输出未截断',note:'两路输出分别截断。教学 Run 时限 60 秒，保存 TTL 为 86460 秒；产物列表不是文件长期存在证明。',labels:['stdout 返回','stderr 返回','保存 TTL'],values:[String(a.returned)+(a.truncated?'（截断）':''),String(b.returned)+(b.truncated?'（截断）':''),ttl+' s']};
}
export function observeRun(mapping:boolean,record:boolean,status:RunStatus,sandboxRunning:boolean){
 if(!mapping||!record)return 'not-found';
 return (status==='pending'||status==='running')&&!sandboxRunning?'failed':status;
}
function recovery(id:string,choice:string,mapping:boolean,record:boolean,status:RunStatus,running:boolean):RouteCase{
 const found=mapping&&record,outcome=observeRun(mapping,record,status,running);
 return {kind:'route',id,choice,result:outcome==='not-found'?'记录未找到 · 结果未知':outcome==='failed'?'观察到失败记录':outcome==='succeeded'?'读取成功记录':outcome==='timed_out'?'读取超时记录':outcome==='pending'?'仍待执行':'仍在运行',note:'未找到映射或记录时无法确定历史结果；未完成记录对应已终止会话时可形成失败记录，不证明外部效果未发生。',labels:['查询映射','运行记录','观察结果'],values:[mapping?'存在':'缺失',found?'存在':'不可读',outcome],nodes:[node('映射',mapping?'done':'unknown',mapping?'存在':'缺失'),node('记录',found?'done':'unknown',found?'可读':'不可读'),node('会话',found?(running?'done':'blocked'):'unknown',found?(running?'运行中':'已终止'):'未核对'),node('结果',outcome==='not-found'?'unknown':outcome==='failed'||outcome==='timed_out'?'blocked':outcome==='running'||outcome==='pending'?'waiting':'done',outcome==='not-found'?'未知':outcome==='failed'?'失败':outcome==='timed_out'?'超时':outcome==='pending'?'待执行':outcome==='running'?'运行中':'成功')]};
}
export const fabricCompute={
 'compute-run':[identity('reuse','有效映射复用',true,true,true),identity('other','另一会话',false,true,true),identity('missing','旧记录缺失',true,true,false)],
 'sync-async-run':[delivery('sync','同步完成','sync','succeeded'),delivery('pending','异步受理','async','pending'),delivery('running','异步运行','async','running'),delivery('failed','异步失败','async','failed'),delivery('timeout','异步超时','async','timed_out')],
 quota:[limit('plain','无依赖准备',60,false,120),limit('deps','含依赖准备',60,true,240),limit('short','时限不足',60,true,180),limit('exact','恰好满足',60,true,210)],
 'result-retention':[retention('full','完整输出',120,80),retention('one','单侧截断',320,80),retention('both','双侧截断',320,300)],
 'compute-recovery':[recovery('complete','终态记录',true,true,'succeeded',false),recovery('running','运行中',true,true,'running',true),recovery('terminated','会话终止',true,true,'running',false),recovery('missing','记录缺失',true,false,'running',false)],
} as const;
