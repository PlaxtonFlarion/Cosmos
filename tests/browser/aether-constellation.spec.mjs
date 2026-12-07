import {test,expect} from '@playwright/test';
import {aetherConstellation} from '../../src/engine/aether-constellation.ts';
test.use({javaScriptEnabled:false});
test('Aether 星群真实入口及原生证据选择',async({page})=>{
 await page.goto('/microcosm/aether/#knowledge-plan');
 await page.locator('[data-knowledge-domain="constellation"] > summary').click();
 await page.locator('[data-planned-chapter="hybrid-topology"] [data-plan-published-link]').click();
 await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
 for(const [kind,trials] of Object.entries(aetherConstellation)){
  const root=page.locator('[data-aether-lab="'+kind+'"]');
  for(const t of trials){
   await root.locator('input[value="'+t.id+'"]').check();
   const panel=root.locator('[data-aether-case]:visible');
   await expect(panel).toHaveCount(1);
   await expect(panel.locator('[data-aether-result]')).toHaveText(t.result);
   await expect(panel.locator('[data-aether-value]')).toHaveText([...t.values]);
  }
 }
});
