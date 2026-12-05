import {test,expect} from '@playwright/test';
test.describe('恢复证据域原生探索',()=>{
  test.use({javaScriptEnabled:false});
  test('五个故障位置及双证据分支可独立回溯',async({page})=>{
    await page.goto('/microcosm/appserver/#knowledge');
    await page.locator('[data-knowledge-chapter="recovery"] > summary').click();
    const root=page.locator('[data-reconstruction]');
    await expect(root.locator('[data-recovery-fault]')).toHaveCount(5);
    const open=async(id)=>{
      const f=root.locator('[data-recovery-fault="'+id+'"]');
      if(await f.getAttribute('open')===null)await f.locator(':scope > summary').click();
      await expect(root.locator('[data-recovery-fault][open]')).toHaveCount(1);
      await expect(f.getByRole('img')).toBeVisible();
      return f;
    };
    const proof=async(f,id,decision,effects,retries)=>{
      const branch=f.locator('[data-recovery-proof="'+id+'"]');
      if(await branch.getAttribute('open')===null)await branch.locator('summary').click();
      await expect(f.locator('[data-recovery-proof][open]')).toHaveCount(1);
      await expect(branch.locator('[data-recovery-decision]')).toHaveAttribute('data-recovery-decision',decision);
      await expect(branch.locator('[data-recovery-effects]')).toHaveText(effects);
      await expect(branch.locator('[data-recovery-retries]')).toHaveText(retries);
    };
    const before=await open('before-effect');
    await proof(before,'unknown','hold','0','0');
    await proof(before,'verified','retry','1','1');
    const after=await open('after-effect');
    await expect(after.locator('[data-recovery-receipt]')).toHaveText('结果未知');
    await proof(after,'unknown','hold','1','0');
    await proof(after,'verified','confirm','1','0');
    await proof(await open('before-record'),'unknown','hold','1','0');
    await proof(await open('after-record'),'verified','complete','1','0');
    await proof(await open('before-publish'),'unknown','publish','0','0');
    await proof(await open('before-effect'),'unknown','hold','0','0');
  });
});
