import type {Vec2} from './fabric-geometry.ts';
type Metrics=readonly [string,string,string];
type Row=Readonly<{id:string;input:string;value:string;score:number|null;rank:number|null;selected:boolean}>;
export type CognitiveCase=Readonly<{id:string;choice:string;result:string;note:string;labels:Metrics;values:Metrics;rows:readonly Row[]}>;
const fmt=(x:number)=>x!==0&&Math.abs(x)<.001?x.toExponential(1):String(Number(x.toFixed(3)));
const tuple=(v:Vec2)=>'('+v.map(fmt).join(', ')+')';
const epsilon=1e-8;
/** 与 Fabric 编码层相同的稳定化公式；零向量没有单位方向。 */
export function normalize(v:Vec2):Vec2{
 const n=Math.hypot(...v)+epsilon;
 return [v[0]/n,v[1]/n];
}
export function candidateScores(query:Vec2,candidates:readonly {id:string;vector:Vec2}[],k:number,enabled=true){
 if(!Number.isInteger(k)||k<1||k>50)throw new RangeError('教学 K 必须满足 API 的 1 至 50 范围');
 if(!enabled)return {scores:[],top:[]};
 const q=normalize(query);
 const scores=candidates.map(c=>{const v=normalize(c.vector);return {id:c.id,score:q[0]*v[0]+q[1]*v[1]};});
 return {scores,top:[...scores].sort((a,b)=>b.score-a.score).slice(0,k)};
}
/** 响应保留输入顺序；排序是调用方独立步骤，不修改响应。 */
export function pairScores(ids:readonly string[],scores:readonly number[]){
 if(ids.length!==scores.length||new Set(ids).size!==ids.length||scores.some(s=>!Number.isFinite(s)))throw new Error('候选身份与评分必须一一对应');
 const response=ids.map((id,i)=>({id,score:scores[i]}));
 return {response,ranking:[...response].sort((a,b)=>b.score-a.score)};
}
function embedding(id:string,choice:string,inputs:readonly {id:string;vector:Vec2}[]):CognitiveCase{
 const rows=inputs.map(c=>({id:c.id,input:tuple(c.vector),value:tuple(normalize(c.vector)),score:Math.hypot(...normalize(c.vector)),rank:null,selected:true}));
 const zeros=inputs.filter(c=>Math.hypot(...c.vector)===0).length;
 return {id,choice,result:'编码矩阵 '+inputs.length+' × 2',note:'每个输入保留一行。长度远大于 epsilon 时归一化长度接近 1；极小向量不满足这一近似，零向量仍为零。此处不执行候选评分。',labels:['编码行数','向量维度','零向量数'],values:[String(inputs.length),'2',String(zeros)],rows};
}
const query:Vec2=[1,0];
const candidates=[{id:'A',vector:[3,0]},{id:'B',vector:[3,4]},{id:'C',vector:[0,2]},{id:'D',vector:[-1,0]}] as const;
function retrieval(id:string,choice:string,k:number,enabled=true):CognitiveCase{
 const {scores,top}=candidateScores(query,candidates,k,enabled);
 const rows=candidates.map(c=>{const score=scores.find(s=>s.id===c.id)?.score??null,idx=top.findIndex(s=>s.id===c.id);return {id:c.id,input:tuple(c.vector),value:score===null?'未评分':fmt(score),score,rank:idx<0?null:idx+1,selected:idx>=0};});
 return {id,choice,result:enabled?'返回 '+top.length+' 个评分条目':'评分未启用',note:enabled?'查询 Q=(1, 0)。只对传入的四个候选计算归一化内积，排序后截取；候选总数不变。':'仍编码全部候选，但关闭评分时不生成排序或 Top-K 结果。',labels:['输入候选','请求 K','返回评分'],values:['4',enabled?String(k):'不适用',String(top.length)],rows};
}
function rerank(id:string,choice:string,ids:readonly string[],scores:readonly number[]):CognitiveCase{
 const {response,ranking}=pairScores(ids,scores);
 const rows=response.map(c=>({id:c.id,input:'Q + '+c.id,value:fmt(c.score),score:c.score,rank:ranking.findIndex(x=>x.id===c.id)+1,selected:true}));
 return {id,choice,result:'响应顺序 '+ids.join(' → '),note:'响应数组按输入顺序返回；调用方派生排名 '+ranking.map(c=>c.id).join(' → ')+'。同分沿用输入顺序。',labels:['候选对数','评分数','派生首位'],values:[String(ids.length),String(scores.length),ranking[0].id],rows};
}
export const fabricCognition={
 embedding:[embedding('query','仅查询',[{id:'Q',vector:[3,4]}]),embedding('pair','查询与候选',[{id:'Q',vector:[3,4]},{id:'A',vector:[6,8]}]),embedding('zero','包含零向量',[{id:'Q',vector:[3,4]},{id:'A',vector:[0,5]},{id:'B',vector:[0,0]}]),embedding('tiny','极小非零向量',[{id:'Q',vector:[3,4]},{id:'A',vector:[1e-8,0]}])],
 retrieval:[retrieval('one','Top-1',1),retrieval('two','Top-2',2),retrieval('all','Top-4',4),retrieval('disabled','关闭评分',2,false)],
 rerank:[rerank('original','原候选顺序',['A','B','C'],[.2,1.4,-.3]),rerank('reordered','交换输入顺序',['C','A','B'],[-.3,.2,1.4]),rerank('tie','出现同分',['A','B','C'],[1.4,1.4,-.3])],
} as const;
