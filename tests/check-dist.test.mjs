import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { siteRoutes } from '../src/content/site-routes.ts';

const gate = fileURLToPath(new URL('../scripts/check-dist.mjs', import.meta.url));

async function fixture(t, extra = '') {
  const cwd = await mkdtemp(join(tmpdir(), 'cosmos-dist-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const dist = join(cwd, 'dist');
  const write = async (name, content) => {
    const file = join(dist, name);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  };
  for (const route of siteRoutes.map(route => route.slice(1))) {
    await write(join(route, 'index.html'), '<title>Cosmos</title><main id="main">' +
      (route === '' ? extra : '') + '</main>');
  }
  await write('_astro/horizon.fixture.js', 'export {};');
  await write('_astro/brand-renderer.fixture.js', 'export {};');
  await write('_astro/cosmos-webgl.fixture.js', 'export {};');
  await write('_astro/entry.fixture.js', 'export {};');
  await mkdir(join(dist, 'empty'));
  return () => spawnSync(process.execPath, ['--experimental-strip-types', gate], { cwd, encoding: 'utf8' });
}

test('静态门禁接受真实脚本、无尾斜杠文档、锚点及外部脚本', async t => {
  const run = await fixture(t, '<a href="/atlas#main">星图</a>' +
    '<script type="module" src="/_astro/entry.fixture.js"></script>' +
    '<script src="https://example.invalid/external.js"></script>');
  const result = run();
  assert.equal(result.status, 0, result.stderr);
});

test('静态门禁拒绝不存在的站内脚本入口', async t => {
  const run = await fixture(t, '<script type="module" src="/_astro/missing.js"></script>');
  const result = run();
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /→ \/_astro\/missing\.js/);
});

test('静态门禁拒绝没有入口文件的目录', async t => {
  const run = await fixture(t, '<a href="/empty">缺失页面</a>');
  const result = run();
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /目标不是静态文件：empty/);
});

test('拒绝提前静态预加载共享 GPU 分块', async t => {
  const run = await fixture(t, '<link rel="modulepreload" href="/_astro/cosmos-webgl.fixture.js">');
  const result = run();
  assert.equal(result.status,1,result.stderr);
  assert.match(result.stderr,/提前静态加载 WebGL/);
});

test('产物诊断报告真实分类、文件字节和压缩体积，不改变原门禁',async t=>{
  const run=await fixture(t,'<script src="/_astro/entry.fixture.js"></script>');
  const result=run();
  assert.equal(result.status,0,result.stderr);
  const assets=result.stdout.split('\n').filter(line=>line.startsWith('ASSET ')).map(line=>JSON.parse(line.slice(6)));
  const entry=assets.find(a=>a.name==='_astro/entry.fixture.js');
  assert.equal(entry.group,'nonRendererJs');
  assert.equal(entry.raw,Buffer.byteLength('export {};'));
  assert.equal(entry.gzip,gzipSync(Buffer.from('export {};')).length);
  assert.equal(assets.filter(a=>a.group==='rendererJs').length,3);
  assert.ok(assets.some(a=>a.group==='maxPageHtml'&&a.name==='index.html'));
});
