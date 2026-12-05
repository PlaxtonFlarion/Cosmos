import {test,expect} from '@playwright/test';
import {universes} from '../../src/content/universes.ts';

test.describe('连续星域阅读与原生双尺度导航',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  test('两个目录保留六章、12 个序章使用同一星域轨道和尺度标识',async({page})=>{
    test.setTimeout(90_000);
    for(const mode of ['macrocosm','microcosm']){
      await page.goto('/'+mode+'/');
      await expect(page.locator('[data-chapter-index] a.chapter')).toHaveCount(6);
      for(const u of universes){
        await page.goto('/'+mode+'/'+u.slug+'/');
        const prelude=page.locator('[data-chapter-prelude]');
        await expect(prelude).toHaveAttribute('data-chapter-prelude',u.slug);
        await expect(prelude).toHaveAttribute('data-chapter-scale',mode);
        await expect(prelude.locator('h1')).toHaveText(mode==='macrocosm'?u.title:u.name);
        const rail=prelude.getByRole('navigation',{name:'星域导航'});
        await expect(rail.getByRole('link')).toHaveCount(6);
        await expect(rail.locator('[aria-current="page"]')).toHaveCount(1);
        await expect(rail.locator('[aria-current="page"]')).toHaveAttribute('href','/'+mode+'/'+u.slug+'/');
        await expect(prelude.locator('.brand-symbol')).toHaveCount(1);
        await expect(prelude.locator('.scale-portal a.action')).toHaveAttribute('href','/'+(mode==='macrocosm'?'microcosm':'macrocosm')+'/'+u.slug+'/');
        const bounds=await prelude.evaluate(el=>[...el.querySelectorAll('a,h1')].every(node=>{const box=node.getBoundingClientRect();return box.left>=-1&&box.right<=innerWidth+1;}));
        expect(bounds,u.slug+' '+mode).toBe(true);
      }
    }
    const rail=page.getByRole('navigation',{name:'星域导航'});
    await rail.getByRole('link',{name:'Memrix',exact:true}).click();
    await expect(page).toHaveURL(/\/microcosm\/memrix\/$/);
    await page.getByRole('navigation',{name:'尺度跃迁'}).locator('a.action').click();
    await expect(page).toHaveURL(/\/macrocosm\/memrix\/$/);
    await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'星图',exact:true}).click();
    await expect(page).toHaveURL(/\/atlas\/$/);
  });
});
