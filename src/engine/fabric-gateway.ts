/** Fabric 87c8d67 接入教学契约。只使用抽象输入，不接触真实服务与凭据。 */
type Metrics=readonly [string,string,string];
type Evidence=Readonly<{id:string;choice:string;result:string;note:string;labels:Metrics;values:Metrics}>;
export const routes=[
 {id:'tensor',label:'编码',unit:'Embedding',response:'JSON'},
 {id:'rerank',label:'交叉评分',unit:'CrossENC',response:'JSON'},
 {id:'yolo',label:'目标检测',unit:'Yolo',response:'JSON'},
 {id:'predict',label:'彩色序列',unit:'InferenceColor',response:'SSE'},
 {id:'predict-gray',label:'灰度序列',unit:'InferenceFaint',response:'SSE'},
] as const;
type Route=typeof routes[number];
type TopologyCase=Evidence&Readonly<{kind:'topology';route:Route}>;
type ContractCase=Evidence&Readonly<{kind:'contract';route:Route;fields:readonly {label:string;present:boolean}[];allowed:boolean}>;
type AdmissionCase=Evidence&Readonly<{kind:'admission';authenticated:boolean;rate:'allow'|'wait'|'reject';decision:'reject-auth'|'reject-rate'|'wait'|'allow'}>;
export type GatewayCase=TopologyCase|ContractCase|AdmissionCase;
function topology(route:Route):TopologyCase{
 return {kind:'topology',id:route.id,choice:route.label,route,result:route.label+' → '+route.unit,note:route.response==='SSE'?'同一序列预测接口按通道选择计算单元；本例为'+(route.id==='predict'?'三通道彩色':'单通道灰度')+'输入，响应为事件流。':'API 路由向对应计算类发起远程调用，结构化响应不等于实际服务已完成。',labels:['接口语义','计算单元','响应形式'],values:[route.label,route.unit,route.response]};
}
export function tensorContract(query:boolean,candidates:boolean){return query||candidates;}
export function rerankContract(query:boolean,candidates:boolean){return query&&candidates;}
export function predictionContract(channels:number){return channels===3||channels===1;}
function contract(id:string,choice:string,route:Route,fields:ContractCase['fields'],allowed:boolean):ContractCase{
 return {kind:'contract',id,choice,route,fields,allowed,result:allowed?'满足本例输入条件':'输入条件不满足',note:'仅检查所选代表性输入条件；允许调用不证明执行成功。拒绝时不展示计算结果。',labels:['输入条件','计算调用','响应契约'],values:[allowed?'满足':'不满足',allowed?'允许':'拒绝',allowed?route.response:'无计算响应']};
}
export function rateDecision(tokensAvailable:boolean,rate:number,maxWait:number){
 if(!Number.isFinite(rate)||rate<=0||!Number.isFinite(maxWait)||maxWait<0)throw new RangeError('教学限流参数无效');
 return tokensAvailable?'allow':1/rate>maxWait?'reject':'wait';
}
export function admissionDecision(authenticated:boolean,rate:AdmissionCase['rate']):AdmissionCase['decision']{
 return !authenticated?'reject-auth':rate==='reject'?'reject-rate':rate==='wait'?'wait':'allow';
}
function admission(id:string,choice:string,authenticated:boolean,tokens:boolean,rate:number,maxWait:number):AdmissionCase{
 const decisionRate=rateDecision(tokens,rate,maxWait),decision=admissionDecision(authenticated,decisionRate);
 return {kind:'admission',id,choice,authenticated,rate:decisionRate,decision,result:{'reject-auth':'鉴权条件不满足','reject-rate':'限流拒绝 · 429',wait:'限流等待 · 尚未准入',allow:'两个教学门禁均通过'}[decision],note:'鉴权与令牌桶为独立条件。合成令牌不足时单次等待为 1/rate；等待不保证后续成功，也不代表实际中间件顺序。',labels:['鉴权结论','限流结论','当前准入'],values:[authenticated?'通过':'拒绝',{allow:'放行',wait:'等待',reject:'拒绝'}[decisionRate],{allow:'允许',wait:'未准入','reject-auth':'拒绝','reject-rate':'拒绝'}[decision]]};
}
export const fabricGateway={
 'service-topology':routes.map(topology),
 'request-contract':[
  contract('tensor','有效编码输入',routes[0],[{label:'查询',present:true},{label:'候选',present:false}],tensorContract(true,false)),
  contract('empty','编码输入为空',routes[0],[{label:'查询',present:false},{label:'候选',present:false}],tensorContract(false,false)),
  contract('rerank','缺少评分候选',routes[1],[{label:'查询',present:true},{label:'候选',present:false}],rerankContract(true,false)),
  contract('stream','三通道序列',routes[3],[{label:'帧数据',present:true},{label:'三通道',present:true}],predictionContract(3)),
 ],
 'request-admission':[admission('auth','鉴权不通过',false,true,2,1),admission('allow','令牌可用',true,true,2,1),admission('wait','允许等待',true,false,2,.5),admission('reject','等待超限',true,false,2,.25)],
} as const;
