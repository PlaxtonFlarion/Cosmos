import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootstrapHorizon } from '../src/engine/horizon-bootstrap.ts';

function fixture(t) {
  const host = {};
  const canvas = { parentElement: host, isConnected: true, hidden: true };
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), { hidden: false });
  let observer;
  class Observer {
    constructor(callback) { this.callback = callback; observer = this; }
    observe() {}
    disconnect() { this.disconnected = true; }
  }
  for (const [key, value] of Object.entries({ window, document, IntersectionObserver: Observer, ResizeObserver: Observer })) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  let resolve, requests = 0, mounts = 0;
  const pending = new Promise(done => { resolve = done; });
  bootstrapHorizon(canvas, () => { requests++; return pending; });
  return {
    canvas, document, observer,
    enter: (visible = true) => observer.callback([{ target: host, isIntersecting: visible }]),
    event: (type, persisted) => window.dispatchEvent(Object.assign(new Event(type), { persisted })),
    finish: async () => { resolve({ mountHorizon() { mounts++; return () => {}; } }); await pending; },
    counts: () => [requests, mounts],
  };
}

test('离开页面后，迟到的动态导入不得挂载', async t => {
  const f = fixture(t);
  f.enter();
  f.event('pagehide', false);
  await f.finish();
  f.event('pageshow', true);
  assert.deepEqual(f.counts(), [1, 0]);
  assert.equal(f.observer.disconnected, true);
});

test('BFCache 挂起期间不挂载，恢复后只挂载一次', async t => {
  const f = fixture(t);
  f.enter();
  f.event('pagehide', true);
  await f.finish();
  assert.deepEqual(f.counts(), [1, 0]);
  f.event('pageshow', true);
  f.enter();
  f.event('pageshow', true);
  assert.deepEqual(f.counts(), [1, 1]);
  assert.equal(f.observer.disconnected, true);
});

test('后台与离开视口时延迟加载或挂载，恢复可见后挂载', async t => {
  const f = fixture(t);
  f.document.hidden = true;
  f.enter();
  assert.deepEqual(f.counts(), [0, 0]);
  f.document.hidden = false;
  f.document.dispatchEvent(new Event('visibilitychange'));
  f.enter(false);
  await f.finish();
  assert.deepEqual(f.counts(), [1, 0]);
  f.enter();
  assert.deepEqual(f.counts(), [1, 1]);
});

test('挂载前画布被移除时释放观察器且不挂载', async t => {
  const f = fixture(t);
  f.enter();
  f.canvas.isConnected = false;
  await f.finish();
  assert.deepEqual(f.counts(), [1, 0]);
  assert.equal(f.observer.disconnected, true);
});
