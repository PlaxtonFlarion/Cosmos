import {test,expect} from '@playwright/test';
import {aetherScheduling} from '../../src/engine/aether-scheduling.ts';
test.use({javaScriptEnabled:false});
test('Scheduling 三章原生条件、图面与证据一致',async({page})=>{
 await page.goto('/microcosm/aether/#knowledge-plan');
 await page.locator('[data-knowledge-domain="scheduling"] > summary').click();
 await page.locator('[data-planned-chapter="device-pool"] [data-plan-published-link]').click();
 await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
 for(const [kind,trials] of Object.entries(aetherScheduling)){
  const root=page.locator('[data-aether-lab="'+kind+'"]');
  for(const t of [...trials,trials[0]]){
   await root.locator('input[value="'+t.id+'"]').check();
   const panel=root.locator('[data-aether-case]:visible');await expect(panel).toHaveCount(1);
   await expect(panel.locator('[data-aether-result]')).toHaveText(t.result);
   await expect(panel.locator('[data-aether-value]')).toHaveText([...t.values]);
   await expect(panel.locator('[data-aether-node-label]')).toHaveText([...t.labels]);
   await expect(panel.locator('[data-aether-node-value]')).toHaveText([...t.values]);
  }
 }
});
