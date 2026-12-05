import { test } from 'node:test';
import assert from 'node:assert/strict';
import { universes } from '../src/content/universes.ts';
import { getProductGuide, guideIndex, referenceIndex } from '../src/content/microcosm-catalog.ts';
import { matchesGuide } from '../src/content/microcosm-search.ts';
import { publicRevision, publicSource, sourceUrl } from '../src/content/microcosm-schema.ts';
import { labs, evaluateLab } from '../src/engine/micro-labs.ts';

test('六章导读、稳定锚点及公开来源契约', () => {
  assert.equal(new Set(guideIndex.map(g => g.href)).size, guideIndex.length);
  for (const u of universes) {
    const doc = getProductGuide(u.slug);
    assert.equal(doc.architecture.length, 4);
    assert.ok(doc.guides.length);
    for (const guide of doc.guides) {
      assert.match(guide.id, /^[a-z][a-z0-9-]+$/);
      assert.ok(guide.steps.length && guide.paragraphs.length);
      if (doc.status === 'public-summary') {
        assert.equal(guide.source.revision, publicRevision);
        assert.ok(sourceUrl(guide.source).includes('/blob/' + publicRevision + '/'));
      } else assert.equal(guide.source, undefined);
    }
  }
  assert.throws(() => publicSource('Assets/Mind/../secret.md'));
  assert.throws(() => publicSource('private/README.md'));
  assert.throws(() => sourceUrl({path:'Assets/Mind/README.md',revision:'main'}));
});

test('旧站参考清单完整且保持历史路径，全文导读搜索支持中英和命令', () => {
  assert.equal(referenceIndex.length, 27);
  assert.equal(new Set(referenceIndex.map(r => r.href)).size, 27);
  assert.ok(referenceIndex.every(r => r.href.startsWith('https://www.appserverx.com/generated/') && r.revision === publicRevision));
  assert.ok(guideIndex.some(g => matchesGuide(g.text, 'MEMRIX --storm')));
  assert.ok(guideIndex.some(g => matchesGuide(g.text, '帧率')));
  assert.ok(!guideIndex.some(g => matchesGuide(g.text, '不存在的关键词XYZ')));
  assert.equal(matchesGuide('ProxyMind MCP', 'ＰｒｏｘｙＭｉｎｄ mcp'), true);
});

test('六种纯离线实验在全部整数输入与异常边界保持确定性', () => {
  for (const [id, spec] of Object.entries(labs)) {
    for (let value = spec.min; value <= spec.max; value++) {
      const result = evaluateLab(id, value);
      assert.ok(result && !/NaN|Infinity/.test(result));
      assert.equal(result, evaluateLab(id, value));
    }
    assert.equal(evaluateLab(id, NaN), evaluateLab(id, spec.initial));
    assert.equal(evaluateLab(id, -999), evaluateLab(id, spec.min));
  }
  assert.equal(evaluateLab('appserver', 5), '执行效果 1 次；去重 4 次');
  assert.equal(evaluateLab('memrix', 10), '最终 150 MiB；总增长 50 MiB');
  assert.equal(evaluateLab('framix', 60), '1000.0 ms');
  assert.equal(evaluateLab('fabric', 90), '0.000');
  assert.equal(evaluateLab('mind', 2), '允许 2 项；阻止 4 项');
  assert.equal(evaluateLab('aether', 5), '3 批');
});
