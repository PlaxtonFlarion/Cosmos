import {test,expect} from '@playwright/test';
import {knowledgeNavigation} from '../../src/content/knowledge-navigation.ts';
test.describe('引力星图原生空间导航',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  test('八个焦域与 24 个真实章节入口、键盘选择及跨域航行',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/microcosm/appserver/#knowledge-orbits');
    const map=page.locator('[data-knowledge-orbits]');
    const radios=map.getByRole('radio');
    await expect(radios).toHaveCount(8);
    const domains=knowledgeNavigation('appserver');
    for(const d of domains){
      await map.locator('input[value="'+d.id+'"]').check();
      const panel=map.locator('[data-orbit-destination="'+d.id+'"]');
      await expect(panel).toBeVisible();
      await expect(map.locator('[data-orbit-destination]:visible')).toHaveCount(1);
      await expect(panel.locator('[data-orbit-chapter]')).toHaveCount(3);
      for(const c of d.chapters)await expect(panel.locator('[data-orbit-chapter="'+c.id+'"]')).toHaveAttribute('href',c.href);
    }
    await radios.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(radios.nth(1)).toBeChecked();
    await map.locator('input[value="genesis"]').check();
    await map.locator('[data-orbit-chapter="intent-identity"]').click();
    await expect(page).toHaveURL(/\/knowledge\/genesis\/#chapter-intent-identity$/);
    await page.locator('[data-chapter-trail="intent-identity"] [data-chapter-next]').click();
    await expect(page).toHaveURL(/\/knowledge\/lifecycle\/#chapter-durable-turn$/);
    await page.locator('[data-chapter-trail="durable-turn"] [data-chapter-previous]').click();
    await expect(page).toHaveURL(/\/knowledge\/genesis\/#chapter-intent-identity$/);
    await page.locator('[data-chapter-trail="intent-identity"] a[href$="#knowledge-orbits"]').click();
    await expect(map).toBeVisible();
  });
  for(const width of [360,768,1440])test('焦域点击区、边界及非重叠 '+width,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/microcosm/appserver/#knowledge-orbits');
    const map=page.locator('[data-knowledge-orbits]');
    const boxes=await map.locator('label').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
    expect(boxes.length).toBe(8);
    for(const [i,a] of boxes.entries()){
      expect(a.w).toBeGreaterThanOrEqual(44);expect(a.h).toBeGreaterThanOrEqual(44);
      expect(a.x).toBeGreaterThanOrEqual(0);expect(a.x+a.w).toBeLessThanOrEqual(width+1);
      for(const b of boxes.slice(i+1))expect(a.x+a.w<=b.x+1||b.x+b.w<=a.x+1||a.y+a.h<=b.y+1||b.y+b.h<=a.y+1).toBe(true);
    }
  });
});
