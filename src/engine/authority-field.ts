/** 独立的通用并发教学模型，不连接实际 AppServer 或外部资源。
 * 单一权威记录以 CAS 获取租约；资源端独立记住已接受的最高令牌。
 * 接收端已观察到新令牌之后，才保证拒绝更旧的令牌。
 */
export type Worker='A'|'B';
export type Authority=Readonly<{owner:Worker|null;version:number;token:number;expires:number}>;
export type Receiver=Readonly<{highest:number;value:Worker|null;accepted:number;rejected:number}>;
export type Grant=Readonly<{worker:Worker;token:number}>;
export const emptyAuthority:Authority={owner:null,version:0,token:0,expires:0};
export const emptyReceiver:Receiver={highest:0,value:null,accepted:0,rejected:0};
export function acquire(current:Authority,worker:Worker,expected:number,now:number){
  if(expected!==current.version)return {authority:current,grant:null,reason:'version' as const};
  if(current.owner!==null&&now<current.expires)return {authority:current,grant:null,reason:'leased' as const};
  const authority:Authority={owner:worker,version:current.version+1,token:current.token+1,expires:now+3};
  return {authority,grant:{worker,token:authority.token},reason:'granted' as const};
}
/** 续约不更换执行身份；拒绝过期或不匹配的权威记录。 */
export function renew(current:Authority,grant:Grant,expected:number,now:number){
  if(expected!==current.version||current.owner!==grant.worker||current.token!==grant.token||now>=current.expires)return {authority:current,renewed:false};
  return {authority:{...current,version:current.version+1,expires:now+3},renewed:true};
}
export function writeResource(current:Receiver,grant:Grant,fenced:boolean):Receiver{
  if(fenced&&grant.token<current.highest)return {...current,rejected:current.rejected+1};
  return {highest:Math.max(current.highest,grant.token),value:grant.worker,accepted:current.accepted+1,rejected:current.rejected};
}
export const authorityEvents=[
  {id:'initial',title:'竞争前',label:'A、B 均读到版本 0，尚无租约。',time:0},
  {id:'acquire',title:'A 获取权威',label:'A 以版本 0 执行 CAS，成功获得令牌 1 与有效期 [0,3)。',time:0},
  {id:'conflict',title:'B 的旧版本被拒绝',label:'B 仍以版本 0 尝试 CAS。实际版本已是 1，租约与令牌不变。',time:1},
  {id:'lease',title:'租约到期',label:'逻辑时间到达 3。A 的授权已到期，但旧执行者可能仍持有令牌 1。',time:3},
  {id:'transfer',title:'B 接管权威',label:'B 以最新版本 1 获取新租约，令牌递增至 2。资源端尚未看到令牌 2。',time:3},
  {id:'publish',title:'B 提交效果',label:'B 的写入抵达资源端，两个对照分支均接受令牌 2；最高已见令牌成为 2。',time:4},
  {id:'stale',title:'A 延迟恢复',label:'旧 A 携令牌 1 写入。启用 Fencing 的资源端拒绝旧令牌；无校验分支接受并覆盖 B 的值。',time:5},
] as const;
export function authorityFrames(){
  let authority=emptyAuthority,protectedResource=emptyReceiver,unprotectedResource=emptyReceiver;
  const grants:Partial<Record<Worker,Grant>>={};
  return authorityEvents.map((event,i)=>{
    let outcome:'idle'|'granted'|'version'|'leased'|'write'='idle';
    let writer:Worker|null=null;
    if(i===1||i===2||i===4){
      const worker=i===1?'A':'B';
      const result=acquire(authority,worker,i===4?1:0,event.time);
      authority=result.authority;outcome=result.reason;
      if(result.grant)grants[worker]=result.grant;
    }else if(i===5||i===6){
      writer=i===5?'B':'A';
      const grant=grants[writer]!;
      protectedResource=writeResource(protectedResource,grant,true);
      unprotectedResource=writeResource(unprotectedResource,grant,false);
      outcome='write';
    }
    return {...event,authority,active:authority.owner!==null&&event.time<authority.expires?authority.owner:null,
      tokens:{A:grants.A?.token??0,B:grants.B?.token??0},protectedResource,unprotectedResource,outcome,writer};
  });
}
