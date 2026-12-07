import type {AetherEvidence} from './aether-constellation.ts';
/** Aether d2f29f7 媒体语义；合成数据，不解码、不连接设备。 */
export function decodeGate(keyRequired:boolean,keyframe:boolean,depth:number){
 if(!Number.isInteger(depth)||depth<0)throw new RangeError('无效队列深度');
 return keyRequired&&!keyframe?'wait-key':depth>12?'backlog':'submit';
}
export function initialMedia(webrtc:boolean,rtc:boolean,jpeg:boolean,decoder:boolean){
 return webrtc&&rtc?'WebRTC':jpeg?'MJPEG':decoder?'WebCodecs':'MSE';
}
// 仅表达两个明确的切换分支，不假定所有错误都回退到截图。
export function rtcFallback(decoder:boolean){return decoder?'WebCodecs':'MSE';}
export const queueLimit=16*1024*1024;
export function queueOffer(queued:number,slots:number,payload:number,previousJPEG=0){
 if(![queued,slots,payload,previousJPEG].every(n=>Number.isSafeInteger(n)&&n>=0)||slots>16||queued>queueLimit||previousJPEG>queued||queued<slots*512||previousJPEG>0&&(slots===0||previousJPEG<513||queued-previousJPEG<(slots-1)*512))throw new RangeError('无效合成订阅');
 const next=queued-previousJPEG+payload+512;
 if(next>queueLimit||(!previousJPEG&&slots===16))return {accepted:false,bytes:queued,slots};
 return {accepted:true,bytes:next,slots:slots+(previousJPEG?0:1)};
}
export const profiles={smooth:600000,balanced:1500000,standard:3000000,high:8000000} as const;
type Quality=keyof typeof profiles;
const levels:readonly Quality[]=['smooth','balanced','standard','high'];
export function adaptation(current:Quality,bitrate:number,sustained:number,cooldown:number){
 if(![bitrate,sustained,cooldown].every(n=>Number.isFinite(n)&&n>=0))throw new RangeError('无效教学带宽');
 const i=levels.indexOf(current);
 let next=i;
 if(bitrate>0&&bitrate<profiles[current]*85/100&&i>0)next--;
 if(i<3&&bitrate>profiles[levels[i+1]]*125/100)next++;
 if(next===i)return current;
 return sustained>=(next>i?20:3)&&cooldown>=(next>i?30:5)?levels[next]:current;
}
function e(id:string,choice:string,result:string,note:string,labels:AetherEvidence['labels'],values:AetherEvidence['values'],states:AetherEvidence['states']):AetherEvidence{return {id,choice,result,note,labels,values,nodes:labels,states};}
function encoding(id:string,choice:string,required:boolean,key:boolean,depth:number){
 const d=decodeGate(required,key,depth);
 return e(id,choice,{submit:'帧可提交解码','wait-key':'等待首个关键帧',backlog:'解码积压 · 重新同步'}[d],'假定 WebCodecs 已配置且未关闭。首帧门禁优先于队列检查；提交解码不代表画面已呈现。',['关键帧门禁','输入帧','解码队列'],[required?'等待':'已通过',key?'关键帧':'增量帧',String(depth)],[!required,key,d==='submit']);
}
function stream(id:string,choice:string,mode:string,next:string,reason:string){
 return e(id,choice,'选择 '+next,'媒体模式为客户端选择或指定失败分支，尚未验证网络、解码器和首帧；画面不代表控制动作完成。',['原模式','触发条件','目标模式'],[mode,reason,next],[true,true,true]);
}
function queue(id:string,choice:string,queued:number,slots:number,payload:number,previous=0){
 const d=queueOffer(queued,slots,payload,previous);
 return e(id,choice,d.accepted?previous?'替换待消费 JPEG':'允许入队':'取消订阅 · 不入队','包计费为合成负载加 512 B，文本及错误为空。独立 JPEG 替换既有等待槽；有序 H.264/日志不能这样丢弃。拒绝值是拒绝前账面快照，不代表取消后仍可消费。',['队列包数','计费字节','入队结论'],[String(d.slots),String(d.bytes),d.accepted?'允许':'拒绝'],[d.slots>0,d.bytes>0,d.accepted]);
}
function adapt(id:string,choice:string,current:Quality,bitrate:number,held:number,cool:number){
 const next=adaptation(current,bitrate,held,cool);
 return e(id,choice,next===current?'保持当前画质':'切换至 '+next,'假定每次观测保持同一候选方向；带宽为合成估计。降档至少持续 3 秒且冷却 5 秒，升档至少持续 20 秒且冷却 30 秒；配置不等于实际帧率。',['当前档位','候选持续','目标档位'],[current,held+' s',next],[true,true,next!==current]);
}
export const aetherSignal={
 encoding:[encoding('delta-first','首帧为增量帧',true,false,0),encoding('key-first','关键帧到达',true,true,0),encoding('delta-next','已同步增量帧',false,false,2),encoding('depth-limit','队列恰好 12',false,false,12),encoding('backlog','队列超过 12',false,false,13)],
 streaming:[stream('rtc','WebRTC 优先','未建立',initialMedia(true,true,false,true),'支持 RTC'),stream('jpeg','独立 JPEG 模式','未建立',initialMedia(false,false,true,true),'JPEG 能力'),stream('decoder','浏览器解码','未建立',initialMedia(true,false,false,true),'支持解码'),stream('mse','无 WebCodecs','未建立',initialMedia(false,false,false,false),'无解码器'),stream('rtc-fail','RTC 失败转发','WebRTC',rtcFallback(true),'RTC 失败'),stream('rtc-mse','RTC 失败且无解码器','WebRTC',rtcFallback(false),'RTC 失败')],
 congestion:[queue('slots','包数已满',8192,16,512),queue('bytes','字节恰好达上限',queueLimit-1024,1,512),queue('overflow','字节超限 1 B',queueLimit-1024,1,513),queue('replace','独立 JPEG 替换',16384,16,1024,1024),adapt('down-wait','降档持续不足','standard',2000000,2,5),adapt('down','降档双门限满足','standard',2000000,3,5),adapt('up-cool','升档冷却不足','balanced',4000000,20,29),adapt('up','升档双门限满足','balanced',4000000,20,30)],
} as const satisfies Record<string,readonly AetherEvidence[]>;
