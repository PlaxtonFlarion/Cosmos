import {test,expect} from '@playwright/test';
test.describe('效果账本原生事件探索',()=>{
  test.use({javaScriptEnabled:false});
  test('回滚、未知回执、策略分叉与重复投递可双向复核',async({page})=>{
    await page.goto('/microcosm/appserver/#knowledge');
    await page.locator('[data-knowledge-chapter="effect"] > summary').click();
    const lab=page.locator('[data-effect-ledger]');
    await expect(lab.locator('[data-ledger-event]')).toHaveCount(8);
    const open=async(id)=>{
      const event=lab.locator('[data-ledger-event="'+id+'"]');
      await event.locator('summary').click();
      await expect(event).toHaveAttribute('open','');
      await expect(lab.locator('[data-ledger-event][open]')).toHaveCount(1);
      await expect(event.getByRole('img')).toBeVisible();
      return event;
    };
    const rollback=await open('rollback');
    await expect(rollback.locator('[data-ledger-outbox]')).toHaveText('无记录');
    const lost=await open('lost');
    await expect(lost.locator('[data-ledger-receipt]')).toHaveText('未知');
    await expect(lost.locator('[data-ledger-safe]')).toHaveText('1');
    const resolve=await open('resolve');
    await expect(resolve.locator('[data-ledger-safe]')).toHaveText('1');
    await expect(resolve.locator('[data-ledger-blind]')).toHaveText('2');
    const redelivery=await open('redelivery');
    await expect(redelivery.locator('[data-ledger-local]')).toHaveText('已完成');
    await expect(redelivery.locator('[data-ledger-blind]')).toHaveText('2');
    const commit=await open('commit');
    await expect(commit.locator('[data-ledger-outbox]')).toHaveText('待发布');
    await expect(commit.locator('[data-ledger-safe]')).toHaveText('0');
  });
});
