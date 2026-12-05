import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dependencyInventory } from '../scripts/dependency-inventory.mjs';

test('依赖清单区分生产共享与开发，缺失元数据不会被当成合规', () => {
  const lock = { lockfileVersion: 3, packages: {
    '': {},
    'node_modules/a': { version: '1.0.0', license: 'MIT', resolved: 'https://registry.npmjs.org/a/-/a.tgz', integrity: 'sha512-example' },
    'node_modules/b': { version: '2.0.0', dev: true, optional: true, resolved: 'file:../b' },
  } };
  const report = dependencyInventory(lock);
  assert.equal(report.total, 2);
  assert.equal(report.productionOrShared, 1);
  assert.equal(report.missingLicense.length, 1);
  assert.equal(report.missingLicense[0].scope, 'development');
  assert.equal(report.missingLicense[0].optional, true);
  assert.equal(report.unverifiedRegistryOrIntegrity[0].path, 'node_modules/b');
  assert.equal(report.packages[0].registry, true);
  assert.throws(() => dependencyInventory({ lockfileVersion: 2 }), /锁文件/);
});
