import type {AetherVisualKind} from './aether-visual.ts';
type Focus=0|1|2;
type Mode='observed'|'boundary'|'waiting'|'rejected'|'unknown';
type Mark=readonly [Focus,Mode];
export const aetherSemantics={
 'hybrid-topology':{offline:[0,'rejected'],connected:[1,'waiting'],inventory:[2,'waiting'],ready:[2,'observed']},
 'node-identity':{reuse:[2,'observed'],other:[0,'rejected'],commit:[2,'observed'],partial:[1,'waiting'],mismatch:[1,'rejected']},
 'device-discovery':{complete:[1,'observed'],timeout:[2,'waiting'],busy:[2,'waiting'],overflow:[1,'rejected'],boundary:[1,'boundary']},
 android:{ready:[2,'observed'],unauthorized:[0,'rejected'],offline:[0,'rejected'],appium:[2,'waiting'],blocked:[2,'waiting']},
 ios:{ready:[2,'observed'],screen:[1,'rejected'],grace:[1,'waiting'],expired:[1,'boundary'],new:[1,'rejected'],'not-ready':[1,'rejected'],bridge:[2,'waiting']},
 'connection-lifecycle':{offline:[0,'rejected'],pending:[1,'waiting'],ready:[1,'observed'],matched:[2,'observed'],stale:[2,'rejected'],replaced:[0,'rejected']},
 encoding:{'delta-first':[0,'waiting'],'key-first':[1,'observed'],'delta-next':[1,'observed'],'depth-limit':[2,'boundary'],backlog:[2,'rejected']},
 streaming:{rtc:[2,'observed'],jpeg:[2,'observed'],decoder:[2,'observed'],mse:[2,'observed'],'rtc-fail':[1,'boundary'],'rtc-mse':[1,'boundary']},
 congestion:{slots:[0,'boundary'],bytes:[1,'boundary'],overflow:[1,'rejected'],replace:[0,'observed'],'down-wait':[1,'waiting'],down:[2,'observed'],'up-cool':[1,'waiting'],up:[2,'observed']},
 'remote-control':{ready:[2,'observed'],denied:[0,'rejected'],wait:[1,'waiting'],stale:[2,'rejected'],cancel:[1,'rejected'],unsupported:[2,'rejected']},
 'ui-automation':{response:[0,'observed'],'read-error':[1,'rejected'],'write-error':[2,'unknown'],locked:[2,'unknown'],missing:[0,'waiting'],closed:[0,'rejected']},
 'device-lease':{grant:[2,'observed'],old:[0,'rejected'],cleanup:[1,'waiting'],isolated:[1,'rejected'],activate:[2,'unknown'],extend:[2,'observed'],late:[2,'boundary'],expired:[0,'boundary'],epoch:[2,'rejected']},
 'device-pool':{ready:[2,'observed'],reserved:[1,'observed'],permission:[2,'observed'],unknown:[2,'unknown'],maintenance:[1,'rejected'],platform:[1,'rejected'],target:[1,'rejected'],demo:[1,'rejected']},
 'parallel-scheduling':{success:[2,'observed'],full:[0,'boundary'],duplicate:[0,'rejected'],'no-candidate':[1,'rejected'],'lease-conflict':[1,'rejected'],'claim-conflict':[2,'rejected'],closing:[0,'rejected']},
 requeue:{lease:[2,'waiting'],unavailable:[1,'unknown'],denied:[1,'rejected'],timeout:[2,'boundary'],restart:[2,'unknown'],cancel:[2,'observed'],claim:[2,'waiting']},
 'app-installation':{matched:[2,'observed'],queued:[0,'waiting'],mismatch:[1,'rejected'],missing:[1,'rejected'],unavailable:[1,'unknown'],'android-build':[1,'boundary'],'ios-version':[1,'unknown'],'ios-match':[2,'observed']},
 'automation-jobs':{queued:[0,'waiting'],partial:[0,'observed'],failed:[2,'observed'],gap:[0,'rejected'],'after-fail':[0,'rejected'],'early-success':[1,'rejected'],complete:[1,'observed']},
 'ai-mcp':{chat:[2,'observed'],mcp:[2,'observed'],missing:[0,'rejected'],denied:[0,'rejected'],invalid:[1,'rejected'],actor:[2,'rejected']},
 timeline:{first:[0,'observed'],recent:[1,'boundary'],negative:[2,'boundary'],limit:[0,'boundary'],full:[0,'rejected'],sealed:[2,'rejected']},
 'execution-evidence':{plain:[0,'observed'],exact:[0,'boundary'],overflow:[1,'boundary'],utf8:[1,'boundary'],valid:[2,'observed'],invalid:[2,'rejected']},
 'pending-recovery':{reserve:[0,'unknown'],cancel:[2,'unknown'],call:[2,'unknown'],invalid:[2,'unknown'],record:[2,'unknown'],confirm:[2,'unknown'],success:[2,'observed'],fenced:[2,'observed'],stale:[1,'boundary'],pending:[2,'rejected'],acquire:[2,'rejected'],changed:[2,'rejected']},
 'account-permissions':{admin:[2,'observed'],key:[2,'boundary'],viewer:[2,'boundary'],expired:[1,'rejected'],disabled:[2,'rejected'],owner:[2,'observed'],'other-key':[1,'rejected'],'own-key':[2,'observed']},
 'node-upgrades':{ready:[2,'observed'],signature:[0,'rejected'],runtime:[0,'rejected'],archive:[0,'rejected'],busy:[1,'waiting'],local:[2,'waiting'],network:[1,'unknown'],stale:[1,'waiting'],confirmed:[2,'waiting'],success:[2,'observed']},
 'migration-rollback':{deployed:[2,'observed'],rollback:[2,'observed'],failed:[0,'observed'],pending:[0,'unknown'],corrupt:[0,'rejected'],backup:[1,'rejected'],inspect:[2,'waiting'],confirm:[2,'observed']},
} as const satisfies Record<AetherVisualKind,Readonly<Record<string,Mark>>>;
// 形状与中文焦点提示双编码，不依赖颜色、动画或推断的成功/失败。
export const semanticStyles={
 observed:{label:'已观察',color:'#b9d7e9',dash:undefined,path:'M-7 0H7M-7 -4V4M7 -4V4'},
 boundary:{label:'边界',color:'#e3c9a0',dash:undefined,path:'M-7 -5V5M7 -5V5M-7 0H7'},
 waiting:{label:'等待',color:'#b2c7e2',dash:'5 3',path:'M-6 -5V5M6 -5V5'},
 rejected:{label:'拒绝',color:'#e2b6a5',dash:undefined,path:'M-6 -5L6 5M-6 5L6 -5'},
 unknown:{label:'未确认',color:'#d1c0e4',dash:'2 3',path:'M-7 0H-3M3 0H7M0 -5V5'},
} as const;
export function aetherSemantic(kind:AetherVisualKind,id:string){
 const map:Readonly<Record<string,Mark>>=aetherSemantics[kind];
 if(!Object.hasOwn(map,id))throw Error('缺少 Aether 条件焦点：'+kind+'/'+id);
 const [focus,mode]=map[id];
 return {focus,mode,...semanticStyles[mode]};
}
