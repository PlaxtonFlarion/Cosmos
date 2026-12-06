import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNarrativePlayback } from '../src/engine/narrative-playback.ts';

function fixture(duration) {
  let next = 0;
  const callbacks = new Map();
  const values = [];
  const states = [];
  const player = createNarrativePlayback({
    request(callback) { callbacks.set(++next, callback); return next; },
    cancel(id) { callbacks.delete(id); },
    render(value) { values.push(value); },
    onPlaying(value) { states.push(value); },
  },duration);
  function tick(time) {
    assert.equal(callbacks.size, 1);
    const [id, callback] = callbacks.entries().next().value;
    callbacks.delete(id);
    callback(time);
  }
  return { player, callbacks, values, states, tick };
}

test('主动播放仅保留一个帧请求，结束后停止并允许重播', () => {
  const { player, callbacks, values, states, tick } = fixture();
  assert.equal(callbacks.size, 0);
  player.play();
  player.play();
  for (let i = 0; i <= 161; i++) {
    if (player.isPlaying()) tick(i * 100);
  }
  assert.equal(values.at(-1), 1);
  assert.equal(callbacks.size, 0);
  assert.deepEqual(states, [true, false]);
  player.play();
  assert.equal(values.at(-1), 0);
  assert.equal(callbacks.size, 1);
});

test('暂停取消待执行帧，恢复不补播，过期回调无法写入新一轮', () => {
  const { player, callbacks, values, tick } = fixture();
  player.play();
  tick(100);
  tick(200);
  const previous = values.at(-1);
  const stale = callbacks.values().next().value;
  player.pause();
  assert.equal(callbacks.size, 0);
  player.play();
  stale(10000);
  assert.equal(callbacks.size, 1);
  assert.equal(values.at(-1), previous);
  tick(20000);
  assert.equal(values.at(-1), previous);
  tick(40000);
  assert.ok(Math.abs(values.at(-1) - previous - 100 / 16000) < 1e-10);
});

test('手动定位取消播放，异常值与端点安全处理', () => {
  const { player, callbacks, values, tick } = fixture();
  player.play();
  player.seek(.5);
  assert.equal(player.isPlaying(), false);
  assert.equal(callbacks.size, 0);
  assert.equal(values.at(-1), .5);
  player.play();
  tick(0);
  assert.equal(values.at(-1), .5);
  player.seek(2);
  assert.equal(values.at(-1), 1);
  player.seek(NaN);
  assert.equal(values.at(-1), 0);
});

test('共享时钟支持电影时长及不回写的手动接管',()=>{
  const {player,callbacks,values,tick}=fixture(2000);
  player.seek(.25,false);
  assert.deepEqual(values,[]);
  player.play();tick(0);assert.equal(values.at(-1),.25);
  tick(100);assert.equal(values.at(-1),.3);
  player.seek(.5,false);assert.equal(callbacks.size,0);assert.equal(values.at(-1),.3);
  player.play();tick(200);assert.equal(values.at(-1),.5);
  for(let i=3;i<=12;i++)tick(i*100);
  assert.equal(values.at(-1),1);assert.equal(callbacks.size,0);
  assert.throws(()=>fixture(0),RangeError);
});

test('播放共用帧队列：已消费回调不能重复推进，重入暂停恢复仍只保留一帧',()=>{
  const callbacks=new Map(),values=[];let id=0,reenter=true;
  const player=createNarrativePlayback({
    request(cb){callbacks.set(++id,cb);return id},
    cancel(key){callbacks.delete(key)},
    render(value){values.push(value);if(reenter){reenter=false;player.pause();player.play();}},
    onPlaying(){},
  },2000);
  player.play();
  const first=callbacks.get(1);callbacks.delete(1);first(100);
  assert.equal(callbacks.size,1);first(200);
  assert.deepEqual(values,[0]);assert.equal(callbacks.size,1);
  const [key,next]=callbacks.entries().next().value;callbacks.delete(key);next(1000);
  assert.deepEqual(values,[0,0]);assert.equal(callbacks.size,1);
  next(1100);assert.deepEqual(values,[0,0]);assert.equal(callbacks.size,1);
  player.pause();assert.equal(callbacks.size,0);
});
