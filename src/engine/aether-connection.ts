import type {AetherEvidence} from './aether-constellation.ts';
/** 固定源码 d2f29f7；独立合成条件，不执行设备动作。 */
export function androidConnection(adb:'device'|'unauthorized'|'offline'|'absent',appium:boolean,supported:boolean,blocked:boolean){
 const ready=adb==='device';
 const webdriver=ready&&appium&&supported&&!blocked;
 return {discovered:adb!=='absent',ready:ready&&!blocked,webdriver};
}
export function iosConnection(attached:boolean,probe:'ready'|'not-ready'|'unknown',size:boolean,priorReady:boolean,sameAttachment:boolean,failures:number,elapsed:number,appium:boolean,bridge:boolean,blocked:boolean){
 if(!Number.isInteger(failures)||failures<0||!Number.isFinite(elapsed)||elapsed<0)throw new RangeError('无效教学探测条件');
 const grace=attached&&probe==='unknown'&&priorReady&&sameAttachment&&failures>=1&&failures<=2&&elapsed<=20;
 const driverReady=attached&&(probe==='ready'&&size||grace);
 const ready=driverReady&&!blocked;
 return {grace,driverReady,ready,webdriver:ready&&appium&&bridge};
}
export function connectionSnapshot(connected:boolean,committed:boolean,current:boolean,matchingGeneration:boolean,waiting:boolean){
 const commandReady=connected&&committed&&current;
 return {commandReady,correlatedReply:commandReady&&matchingGeneration&&waiting};
}
function evidence(id:string,choice:string,result:string,note:string,labels:AetherEvidence['labels'],values:AetherEvidence['values'],states:AetherEvidence['states']):AetherEvidence{
 return {id,choice,result,note,labels,values,nodes:labels,states};
}
function android(id:string,choice:string,adb:Parameters<typeof androidConnection>[0],appium:boolean,supported=true,blocked=false){
 const d=androidConnection(adb,appium,supported,blocked);
 return evidence(id,choice,d.webdriver?'具备教学控制候选条件':d.ready?'设备就绪 · 控制未就绪':'设备未就绪','ADB device 状态可形成驱动 ready；真实 UI 控制仍要求 Appium 可用、支持平台且未被隔离。本例不取得租约。',['ADB 状态','设备就绪','控制候选'],[adb==='device'?'device':adb==='absent'?'未发现':adb==='offline'?'offline':'未授权',d.ready?'是':'否',d.webdriver?'是':'否'],[d.discovered,d.ready,d.webdriver]);
}
type IOSInput=Parameters<typeof iosConnection>;
function ios(id:string,choice:string,input:IOSInput){
 const d=iosConnection(...input);
 return evidence(id,choice,d.grace?'暂保既有快照 · 待复查':d.webdriver?'具备教学控制候选条件':d.driverReady?'驱动已就绪':'设备未就绪','同一 USB 附着的暂时探测失败最多容忍两次且距最近就绪不超过 20 秒；明确未就绪或新附着不使用旧快照。Appium 桥接与隔离状态另行判断。',['USB 附着','WDA 快照','控制候选'],[input[0]?'存在':'缺失',d.grace?'待复查':d.driverReady?'已就绪':'未就绪',d.webdriver?'是':'否'],[input[0],d.driverReady,d.webdriver]);
}
function connection(id:string,choice:string,connected:boolean,committed:boolean,current:boolean,matching:boolean,waiting:boolean){
 const d=connectionSnapshot(connected,committed,current,matching,waiting);
 return evidence(id,choice,d.correlatedReply?'回执可关联':d.commandReady?'命令通道可用 · 无匹配回执':connected?'连接尚无有效准入':'连接已断开','当前连接须先提交有效清单；回执还须符合当前进程代次及等待中的命令身份。关联回执不代表动作成功。',['当前连接','命令就绪','回执关联'],[connected&&current?'在线':'无效',d.commandReady?'是':'否',d.correlatedReply?'匹配':'无'],[connected&&current,d.commandReady,d.correlatedReply]);
}
export const aetherConnection={
 android:[android('ready','ADB 与 Appium 就绪','device',true),android('unauthorized','ADB 未授权','unauthorized',true),android('offline','设备离线','offline',true),android('appium','Appium 未就绪','device',false),android('blocked','会话回收未确认','device',true,true,true)],
 ios:[ios('ready','USB、WDA 与 Appium 就绪',[true,'ready',true,false,true,0,0,true,true,false]),ios('screen','缺少有效尺寸',[true,'ready',false,false,true,0,0,true,true,false]),ios('grace','同附着暂时探测失败',[true,'unknown',true,true,true,2,20,true,true,false]),ios('expired','复查时间超限',[true,'unknown',true,true,true,2,21,true,true,false]),ios('new','新 USB 附着',[true,'unknown',true,true,false,1,1,true,true,false]),ios('not-ready','WDA 明确未就绪',[true,'not-ready',true,true,true,1,1,true,true,false]),ios('bridge','缺少 Appium 桥接',[true,'ready',true,false,true,0,0,true,false,false])],
 'connection-lifecycle':[connection('offline','连接断开',false,false,false,false,false),connection('pending','新连接等待清单',true,false,true,false,false),connection('ready','有效清单已提交',true,true,true,true,false),connection('matched','当前代次回执',true,true,true,true,true),connection('stale','旧代次回执',true,true,true,false,true),connection('replaced','连接已被替换',true,true,false,true,true)],
} as const satisfies Record<string,readonly AetherEvidence[]>;
