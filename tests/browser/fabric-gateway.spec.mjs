import {test,expect} from '@playwright/test';
import {fabricGateway} from '../../src/engine/fabric-gateway.ts';
test.describe('Fabric 接入架构原生实验',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('三章十二切面与路由、输入、准入证据一致',async({page})=>{
  await page.goto('/microcosm/fabric/knowledge/gateway/');
  await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
  for(const [kind,trials] of Object.entries(fabricGateway)){
   const lab=page.locator('[data-fabric-lab="'+kind+'"]');
   for(const trial of trials){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(panel).toBeVisible();
    await expect(lab.getByRole('img')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-result]')).toHaveText(trial.result);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
    if(trial.kind==='topology'){
     await expect(panel.locator('[data-route-active="true"]')).toHaveAttribute('data-gateway-route',trial.route.id);
     await expect(panel.locator('[data-gateway-response]')).toHaveText(trial.route.response);
    }
    if(trial.kind==='contract'){
     expect(await panel.locator('[data-contract-field]').evaluateAll(nodes=>nodes.map(n=>n.dataset.present==='true'))).toEqual(trial.fields.map(f=>f.present));
     await expect(panel.locator('[data-contract-allowed]')).toHaveAttribute('data-contract-allowed',String(trial.allowed));
    }
    if(trial.kind==='admission')await expect(panel.locator('[data-admission-decision]')).toHaveAttribute('data-admission-decision',trial.decision);
   }
  }
  await expect(page.locator('#chapter-service-topology [data-chapter-previous]')).toHaveCount(0);
  await expect(page.locator('#chapter-request-admission [data-chapter-next]')).toHaveAttribute('href','/microcosm/fabric/knowledge/geometry/#chapter-vector-representation');
 });
});
