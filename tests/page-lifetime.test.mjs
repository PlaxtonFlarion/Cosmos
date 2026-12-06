import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPageLifetime} from '../src/engine/page-lifetime.ts';
test('生命周期先撤销活动资格再挂起，缓存恢复保留订阅，永久离开不可恢复',()=>{
  const prev=Object.getOwnPropertyDescriptors(globalThis),win=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false});
  Object.defineProperties(globalThis,{window:{value:win,configurable:true},document:{value:doc,configurable:true}});
  try{
    const states=[];
    const life=createPageLifetime(()=>states.push(['stop',life.active()]),()=>states.push(['resume',life.active()]));
    const transition=(type,persisted)=>win.dispatchEvent(Object.assign(new Event(type),{persisted}));
    doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
    doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
    transition('pagehide',true);doc.dispatchEvent(new Event('visibilitychange'));
    transition('pageshow',true);
    assert.equal(life.signal.aborted,false);
    transition('pagehide',false);
    assert.equal(life.signal.aborted,true);
    transition('pageshow',true);
    assert.equal(life.active(),false);
    assert.deepEqual(states,[['stop',false],['resume',true],['stop',false],['stop',false],['resume',true],['stop',false]]);
  }finally{
    for(const name of ['window','document'])if(prev[name])Object.defineProperty(globalThis,name,prev[name]);else delete globalThis[name];
  }
});
