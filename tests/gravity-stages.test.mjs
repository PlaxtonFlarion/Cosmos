import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gravityStages } from '../src/content/gravity-stages.ts';

test('引力叙事保持五阶段的稳定标识、顺序及完整文案', () => {
  assert.deepEqual(gravityStages.map(stage => stage.id), ['chaos', 'gravity', 'order', 'disorder', 'reconstruction']);
  assert.deepEqual(gravityStages.map(stage => stage.title), ['混沌', '引力', '秩序', '失序', '重建']);
  for (const stage of gravityStages) assert.ok(stage.description.trim().length > 0);
});
