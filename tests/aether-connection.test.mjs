import {test} from 'node:test';
import assert from 'node:assert/strict';
import {androidConnection,iosConnection,connectionSnapshot,aetherConnection} from '../src/engine/aether-connection.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedChapterHref} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
test('Android 发现、驱动和 Appium 条件独立',()=>{
 for(const adb of ['device','unauthorized','offline','absent'])for(const appium of [true,false])for(const supported of [true,false])for(const blocked of [true,false]){
  const d=androidConnection(adb,appium,supported,blocked);
  assert.equal(d.discovered,adb!=='absent');assert.equal(d.ready,adb==='device'&&!blocked);assert.equal(d.webdriver,adb==='device'&&appium&&supported&&!blocked);
 }
});
test('iOS 同附着宽限双边界、显式不就绪与桥接',()=>{
 const probe=(p,same,f,t,bridge=true,blocked=false)=>iosConnection(true,p,true,true,same,f,t,true,bridge,blocked);
 assert.equal(probe('unknown',true,2,20).grace,true);
 assert.equal(probe('unknown',true,3,20).grace,false);
 assert.equal(probe('unknown',true,2,20.01).grace,false);
 assert.equal(probe('unknown',false,1,1).grace,false);
 assert.equal(probe('not-ready',true,1,1).driverReady,false);
 assert.equal(probe('ready',true,0,0,false).webdriver,false);
 assert.equal(probe('ready',true,0,0,true,true).webdriver,false);
 assert.equal(iosConnection(false,'ready',true,true,true,1,1,true,true,false).driverReady,false);
 assert.equal(iosConnection(true,'ready',false,true,true,1,1,true,true,false).driverReady,false);
});
test('命令准入与回执匹配共 32 种布尔组合',()=>{
 for(let mask=0;mask<32;mask++){
  const flags=Array.from({length:5},(_,i)=>Boolean(mask&(1<<i)));
  const d=connectionSnapshot(...flags);assert.equal(d.commandReady,flags.slice(0,3).every(Boolean));assert.equal(d.correlatedReply,flags.every(Boolean));
 }
});
test('六章 32 条件与 12 条关联',()=>{
 const chapters=publishedChapters('aether').filter(c=>Object.hasOwn(aetherConnection,c.id)||['hybrid-topology','node-identity','device-discovery'].includes(c.id));
 assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherExperiments).filter(id=>chapters.some(c=>c.id===id)));
 assert.equal(Object.values(aetherConnection).flat().length,18);
 assert.equal(chapters.flatMap(c=>aetherExperiments[c.id]).length,32);
 for(const c of chapters){const links=knowledgeConnections('aether',c.id);assert.equal(links.length,2);for(const link of links)assert.equal(link.href,publishedChapterHref('aether',link.id));for(const t of aetherExperiments[c.id])assert.deepEqual(t.nodes,t.labels);}
});
