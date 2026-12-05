import {test,expect} from '@playwright/test';

test.describe('并发权威场原生事件探索',()=>{
  test.use({javaScriptEnabled:false});
  test('七个时刻可双向探索，资源分支保持模型证据',async({page})=>{
    await page.goto('/microcosm/appserver/#knowledge');
    await page.locator('[data-knowledge-chapter="authority"] > summary').click();
    const field=page.locator('[data-authority-field]');
    await expect(field.locator('[data-authority-event]')).toHaveCount(7);
    const open=async(id)=>{
      const event=field.locator('[data-authority-event="'+id+'"]');
      await event.locator('summary').click();
      await expect(event).toHaveAttribute('open','');
      await expect(field.locator('[data-authority-event][open]')).toHaveCount(1);
      await expect(event.getByRole('img')).toBeVisible();
      return event;
    };
    const stale=await open('stale');
    await expect(stale.locator('[data-authority-protected]')).toHaveText('B');
    await expect(stale.locator('[data-authority-unprotected]')).toHaveText('A');
    const lease=await open('lease');
    await expect(lease.locator('[data-authority-owner]')).toHaveText('无');
    const transfer=await open('transfer');
    await expect(transfer.locator('[data-authority-owner]')).toHaveText('B');
    await expect(transfer.locator('[data-authority-protected]')).toHaveText('空');
    const publish=await open('publish');
    await expect(publish.locator('[data-authority-protected]')).toHaveText('B');
    await expect(publish.locator('[data-authority-unprotected]')).toHaveText('B');
  });
});
