/** Aether d2f29f7 的代表性控制流；不使用真实设备、网络或时钟。 */
type Triple=readonly [string,string,string];
export type AetherEvidence=Readonly<{id:string;choice:string;result:string;note:string;labels:Triple;values:Triple;nodes:readonly [string,string,string];states:readonly [boolean,boolean,boolean]}>;
export function topology(connected:boolean,committed:boolean,ready:number){
 if(!Number.isInteger(ready)||ready<0||ready>4)throw new RangeError('设备数超出教学范围');
 const online=connected?2:0,inventory=connected&&committed?2:0;
 return {online,inventory,candidates:inventory?ready:0};
}
export function identity(saved:boolean,sameCenter:boolean,receipt:'complete'|'partial'|'mismatch'){
 return saved?(sameCenter?'reuse':'reject'):receipt==='complete'?'commit':'pending';
}
export function discovery(first:number,second:number,state:'complete'|'timeout'|'busy'){
 if(![first,second].every(n=>Number.isInteger(n)&&n>=0&&n<=256))throw new RangeError('无效驱动清单');
 const count=first+(state==='complete'?second:0);
 return {published:count>256?0:count,overflow:count>256,inflight:state==='complete'?0:1};
}
function topologyCase(id:string,choice:string,c:boolean,i:boolean,r:number):AetherEvidence{
 const t=topology(c,i,r);
 return {id,choice,result:t.candidates?'存在控制候选':t.inventory?'清单已提交 · 未就绪':t.online?'连接已建立 · 等待清单':'节点未连接',note:'连接与清单就绪分别观察；控制候选仍需权限与实际租约。各切面为独立合成快照。',labels:['已连接节点','有效清单','控制候选'],values:[String(t.online),String(t.inventory),String(t.candidates)],nodes:['已连接节点','有效清单','控制候选'],states:[!!t.online,!!t.inventory,!!t.candidates]};
}
function identityCase(id:string,choice:string,saved:boolean,same:boolean,receipt:'complete'|'partial'|'mismatch'):AetherEvidence{
 const d=identity(saved,same,receipt),ok=d==='reuse'||d==='commit';
 return {id,choice,result:{reuse:'复用已保存身份',reject:'拒绝跨中心复用',commit:'提交候选身份',pending:'候选未提交'}[d],note:'已保存身份绑定中心；首次注册必须取得完整且匹配的回执并成功保存。候选不是已提交身份。',labels:['原本地身份','注册候选','本次有效身份'],values:[saved?'N1':'无',saved?'无':'N2',d==='reuse'?'N1':d==='commit'?'N2':'无'],nodes:['原本地身份','注册候选','本次有效身份'],states:[saved,!saved,ok]};
}
function discoveryCase(id:string,choice:string,a:number,b:number,state:'complete'|'timeout'|'busy'):AetherEvidence{
 const d=discovery(a,b,state);
 return {id,choice,result:d.overflow?'整轮清单超限':state==='complete'?'本轮结果可发布':'部分结果可发布',note:'只合并本轮有效结果；超时或前轮在途的驱动不贡献本轮清单，仍可能运行。超限时整轮不发布。',labels:['驱动 A 结果','可发布设备','仍在途驱动'],values:[String(a),String(d.published),String(d.inflight)],nodes:['驱动 A 结果','可发布设备','仍在途驱动'],states:[a>0,d.published>0,d.inflight>0]};
}
export const aetherConstellation={
 'hybrid-topology':[topologyCase('offline','节点断线',false,false,0),topologyCase('connected','已连接',true,false,0),topologyCase('inventory','清单提交',true,true,0),topologyCase('ready','设备就绪',true,true,3)],
 'node-identity':[identityCase('reuse','同中心复用',true,true,'complete'),identityCase('other','中心变更',true,false,'complete'),identityCase('commit','注册成功',false,true,'complete'),identityCase('partial','回执不完整',false,true,'partial'),identityCase('mismatch','回执不匹配',false,true,'mismatch')],
 'device-discovery':[discoveryCase('complete','均已完成',3,2,'complete'),discoveryCase('timeout','驱动超时',3,2,'timeout'),discoveryCase('busy','前轮仍在途',3,2,'busy'),discoveryCase('overflow','整轮超限',200,57,'complete'),discoveryCase('boundary','恰好达上限',200,56,'complete')],
} as const satisfies Record<string,readonly AetherEvidence[]>;
export function aetherCases(kind:string):readonly AetherEvidence[]|undefined{
 return Object.hasOwn(aetherConstellation,kind)?aetherConstellation[kind as keyof typeof aetherConstellation]:undefined;
}
