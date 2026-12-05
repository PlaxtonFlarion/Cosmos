import {test,expect} from '@playwright/test';
test('身份及状态镜头联通既有实验，配置可重现',async({page})=>{
  await page.goto('/microcosm/appserver/#knowledge');
  const identity=page.locator('[data-order-knowledge="identity"]');
  await expect(identity.getByRole('img')).toBeVisible();
  await identity.locator('[data-order-shot="compare-5"]').click();
  const lab=page.locator('[data-engineering]');
  await expect(lab).toHaveAttribute('data-engineering-mode','compare');
  await expect(lab.locator('[data-engineering-step]')).toHaveValue('5');
  await expect(lab.locator('[data-causal-count]')).toHaveText('2');
  await page.goto('/microcosm/appserver/#knowledge');
  const state=page.locator('[data-knowledge-chapter="state"]');
  await state.locator('summary').click();
  await state.locator('[data-order-shot="fault-3"]').click();
  await expect(lab.locator('[data-engineering-step]')).toHaveValue('3');
  await expect(lab.locator('[data-causal-count]')).toHaveText('1');
  await expect(lab.locator('[data-engineering-value]').last()).toHaveText('待确认');
});
test.describe('原生视觉镜头',()=>{
  test.use({javaScriptEnabled:false});
  test('禁用脚本仍可阅读身份与状态证据图',async({page})=>{
    await page.goto('/microcosm/appserver/#knowledge');
    await expect(page.locator('[data-order-knowledge="identity"] svg')).toBeVisible();
    await page.locator('[data-knowledge-chapter="state"] summary').click();
    await expect(page.locator('[data-order-knowledge="state"] svg')).toBeVisible();
    await expect(page.locator('[data-order-knowledge="state"] a')).toHaveCount(7);
  });
});
