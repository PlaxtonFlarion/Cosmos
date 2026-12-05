import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budgets, budgetViolations } from '../scripts/asset-budgets.mjs';

test('回归预算允许边界值，逐项拒绝超出及无效测量', () => {
  assert.deepEqual(budgetViolations(budgets), []);
  for (const key of Object.keys(budgets)) {
    for (const value of [budgets[key] + 1, NaN, Infinity, -1, undefined]) {
      const issues = budgetViolations({ ...budgets, [key]: value });
      assert.equal(issues.length, 1);
      assert.ok(issues[0].startsWith(key + ':'));
    }
  }
});
