import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeGate,initialMedia,rtcFallback,queueLimit,queueOffer,adaptation,aetherSignal} from '../src/engine/aether-signal.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedChapterHref} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
test('首帧门禁优先及队列临界值',()=>{
 for(const required of [true,false])for(const key of [true,false])for(const n of [0,12,13])assert.equal(decodeGate(required,key,n),required&&!key?'wait-key':n>12?'backlog':'submit');
});
test('媒体初始选择与 RTC 切换',()=>{
 for(let m=0;m<16;m++){
  const [w,r,j,d]=Array.from({length:4},(_,i)=>Boolean(m&(1<<i)));
  assert.equal(initialMedia(w,r,j,d),w&&r?'WebRTC':j?'MJPEG':d?'WebCodecs':'MSE');
 }
 assert.equal(rtcFallback(true),'WebCodecs');assert.equal(rtcFallback(false),'MSE');
});
test('计费字节与等待槽，独立 JPEG 替换',()=>{
 assert.equal(queueOffer(8192,16,512).accepted,false);
 assert.deepEqual(queueOffer(queueLimit-1024,1,512),{accepted:true,bytes:queueLimit,slots:2});
 assert.equal(queueOffer(queueLimit-1024,1,513).accepted,false);
 assert.deepEqual(queueOffer(16384,16,1024,1024),{accepted:true,bytes:16896,slots:16});
 assert.throws(()=>queueOffer(0,0,0,1),RangeError);
});
test('带宽阈值严格比较且持续与冷却均满足才调整',()=>{
 assert.equal(adaptation('standard',2550000,3,5),'standard');
 assert.equal(adaptation('standard',2549999,3,5),'balanced');
 assert.equal(adaptation('standard',2000000,2.99,5),'standard');
 assert.equal(adaptation('standard',2000000,3,4.99),'standard');
 assert.equal(adaptation('balanced',3750000,20,30),'balanced');
 assert.equal(adaptation('balanced',3750001,20,30),'standard');
 assert.equal(adaptation('balanced',4000000,19.99,30),'balanced');
 assert.equal(adaptation('balanced',4000000,20,29.99),'balanced');
 assert.equal(adaptation('smooth',1,100,100),'smooth');
 assert.equal(adaptation('high',20000000,100,100),'high');
 assert.equal(adaptation('standard',0,100,100),'standard');
});
test('九章 51 条件 18 关联均已注册',()=>{
 const chapters=publishedChapters('aether').filter(c=>['hybrid-topology','node-identity','device-discovery','android','ios','connection-lifecycle','encoding','streaming','congestion'].includes(c.id));
 assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherExperiments).filter(id=>chapters.some(c=>c.id===id)));
 assert.equal(Object.values(aetherSignal).flat().length,19);
 assert.equal(chapters.flatMap(c=>aetherExperiments[c.id]).length,51);
 for(const c of chapters){const links=knowledgeConnections('aether',c.id);assert.equal(links.length,2);for(const l of links)assert.equal(l.href,publishedChapterHref('aether',l.id));for(const t of aetherExperiments[c.id])assert.deepEqual(t.nodes,t.labels);}
});
