type Metrics=readonly [string,string,string];
type Evidence=Readonly<{id:string;choice:string;result:string;note:string;labels:Metrics;values:Metrics}>;
export type Box=readonly [number,number,number,number];
type Detection=Readonly<{id:string;box:Box;score:number}>;
export const imageSize=[300,150] as const;
/** 依据 Fabric YOLO 后处理的归一化位置、面积与评分分段。输入为已返回的合成框。 */
export function describeBox(box:Box,score:number,width:number,height:number){
 const [x1,y1,x2,y2]=box;
 const cx=(x1+x2)/2/width,cy=(y1+y2)/2/height,area=(x2-x1)/width*(y2-y1)/height;
 const position=(cy<.33?'top':cy<.66?'center':'bottom')+'-'+(cx<.33?'left':cx<.66?'center':'right');
 return {position,area,size:area<.02?'small':area<.08?'medium':'large',level:score>=.9?'high':score>=.7?'mid':'low'};
}
type DetectionCase=Evidence&Readonly<{kind:'detection';objects:readonly (Detection&ReturnType<typeof describeBox>)[]}>;
type ClassificationCase=Evidence&Readonly<{kind:'classification';channels:number;modelChannels:number;scores:readonly number[];threshold:number;prediction:number|null;matched:boolean}>;
type SequenceCase=Evidence&Readonly<{kind:'sequence';start:number;end:number;samples:readonly number[]}>;
export type VisionCase=DetectionCase|ClassificationCase|SequenceCase;
function detection(id:string,choice:string,items:readonly Detection[]):DetectionCase{
 const objects=items.map(o=>({...o,...describeBox(o.box,o.score,...imageSize)}));
 return {kind:'detection',id,choice,objects,result:objects.length?'返回 '+objects.length+' 条检测记录':'无返回检测框',note:objects.length?'每个框的归一化中心、相对面积和已保留两位小数的返回评分决定描述。'+objects.map(o=>o.id+'：'+o.position+' / '+o.size+' / '+o.level).join('；')+'。':'本例检测结果为空，不证明画面没有对象。',labels:['检测框数','描述条目','高置信度框'],values:[String(objects.length),String(objects.length),String(objects.filter(o=>o.level==='high').length)]};
}
/** 通道门禁先于预测；阈值采用本例显式合成值，不是服务默认配置。 */
export function classify(channels:number,modelChannels:number,scores:readonly number[],threshold:number){
 if(channels!==modelChannels)return {matched:false,prediction:null};
 if(!scores.length||scores.some(s=>!Number.isFinite(s)))throw new Error('评分无效');
 const max=Math.max(...scores);
 return {matched:true,prediction:max<threshold?null:scores.indexOf(max)};
}
function classification(id:string,choice:string,channels:number,modelChannels:number,scores:readonly number[]):ClassificationCase{
 const threshold=.6,m=classify(channels,modelChannels,scores,threshold);
 return {kind:'classification',id,choice,channels,modelChannels,scores:m.matched?scores:[],threshold,...m,result:!m.matched?'通道不匹配 · 停止':m.prediction===null?'未知类别':'预测类别 '+m.prediction,note:!m.matched?'输入与模型通道不一致，停止分类，不绘制预测评分。':'教学阈值为 0.6，只有最大评分达到阈值才返回其类别；合成评分不代表真实模型精度。',labels:['输入通道','模型通道','类别结果'],values:[String(channels),String(modelChannels),!m.matched?'未执行':m.prediction===null?'未知':String(m.prediction)]};
}
/** VideoCutRange.pick 非随机分支：包含端点的区间长度，三次等分取整。 */
export function sampleFrames(start:number,end:number,count=3){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||!Number.isSafeInteger(count)||count<1)throw new RangeError('帧区间无效');
 return Array.from({length:count},(_,i)=>Math.trunc(start+(end-start+1)/(count+1)*(i+1)));
}
function sequence(id:string,choice:string,start:number,end:number):SequenceCase{
 const samples=sampleFrames(start,end);
 return {kind:'sequence',id,choice,start,end,samples,result:'采样帧 '+samples.join(' / '),note:'区间包含两端，共 '+(end-start+1)+' 帧；采样记录保留重复帧号，未采样帧的实际阶段未知。',labels:['区间帧数','采样次数','不同帧数'],values:[String(end-start+1),String(samples.length),String(new Set(samples).size)]};
}
const A={id:'A',box:[22,26,62,58],score:.92} as const;
const B={id:'B',box:[121,57,177,108],score:.78} as const;
const C={id:'C',box:[239,104,264,125],score:.56} as const;
export const fabricVision={
 detection:[detection('single','单个检测框',[A]),detection('multiple','多个检测框',[A,B,C]),detection('empty','空检测结果',[])],
 classification:[classification('rgb','彩色匹配',3,3,[.82,.11,.07]),classification('gray','灰度匹配',1,1,[.13,.72,.15]),classification('mismatch','通道不符',3,1,[]),classification('unknown','低于教学阈值',1,1,[.42,.34,.24]),classification('exact','恰好达到阈值',1,1,[.6,.3,.1])],
 'sequence-analysis':[sequence('long','长区间',1,8),sequence('short','短区间',3,5),sequence('single','单帧区间',4,4)],
} as const;
