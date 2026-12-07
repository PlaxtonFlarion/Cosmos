import {test,expect} from '@playwright/test';
import {aetherSignal} from '../../src/engine/aether-signal.ts';
test.use({javaScriptEnabled:false});
test('Signal 三章真实路由、原生条件、图面与证据',async({page})=>{
 await page.goto('/microcosm/aether/#knowledge-plan');
 await page.locator('[data-knowledge-domain="signal"] > summary').click();
 await page.locator('[data-planned-chapter="encoding"] [data-plan-published-link]').click();
 await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
 for(const [kind,trials] of Object.entries(aetherSignal)){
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
