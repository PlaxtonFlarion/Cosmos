import {test,expect} from '@playwright/test';
test.describe('兼容知识实验的共享静态图层',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  test('每一事件可独立展开且共用图层引用有效',async({page})=>{
    await page.goto('/microcosm/appserver/#knowledge');
    for(const [chapter,selector,id,count] of [['authority','[data-authority-event]','authority-static-backdrop',7],['effect','[data-ledger-event]','ledger-static-backdrop',8],['recovery','[data-recovery-fault]','recovery-static-backdrop',5]]){
      const root=page.locator('#knowledge-'+chapter);
      await root.locator(':scope > summary').click();
      await expect(page.locator('#'+id)).toHaveCount(1);
      const events=root.locator(selector);
      await expect(events).toHaveCount(count);
      for(const event of await events.all()){
        if(await event.getAttribute('open')===null)await event.locator(':scope > summary').click();
        const use=event.locator('svg[role="img"] use[href="#'+id+'"]');
        await expect(use).toBeVisible();
        const box=await use.evaluate(el=>{const b=el.getBBox();return [b.width,b.height]});
        expect(box[0]).toBeGreaterThan(0);expect(box[1]).toBeGreaterThan(0);
      }
    }
  });
});
