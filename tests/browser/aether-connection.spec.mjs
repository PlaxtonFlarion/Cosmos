import {test,expect} from '@playwright/test';
import {aetherConnection} from '../../src/engine/aether-connection.ts';
test.use({javaScriptEnabled:false});
test('Connection 三章原生交互、模型证据与图面一致',async({page})=>{
 await page.goto('/microcosm/aether/#knowledge-plan');
 await page.locator('[data-knowledge-domain="connection"] > summary').click();
 await page.locator('[data-planned-chapter="android"] [data-plan-published-link]').click();
 await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
 for(const [kind,trials] of Object.entries(aetherConnection)){
  const root=page.locator('[data-aether-lab="'+kind+'"]');
  for(const t of [...trials,...trials.slice(0,1)]){
   await root.locator('input[value="'+t.id+'"]').check();
   const panel=root.locator('[data-aether-case]:visible');await expect(panel).toHaveCount(1);
   await expect(panel.locator('[data-aether-result]')).toHaveText(t.result);
   await expect(panel.locator('[data-aether-value]')).toHaveText([...t.values]);
   await expect(panel.locator('[data-aether-node-label]')).toHaveText([...t.labels]);
   await expect(panel.locator('[data-aether-node-value]')).toHaveText([...t.values]);
  }
 }
});
