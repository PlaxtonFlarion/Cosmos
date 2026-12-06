import {test,expect} from '@playwright/test';
import {universes} from '../../src/content/universes.ts';

test.describe('连续星域阅读与原生双尺度导航',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  test('两个目录保留六章、12 个序章使用同一星域轨道和尺度标识',async({page})=>{
    test.setTimeout(90_000);
    const fields={macrocosm:new Set(),microcosm:new Set()};
    for(const mode of ['macrocosm','microcosm']){
      await page.goto('/'+mode+'/');
      await expect(page.locator('[data-chapter-index] a.chapter')).toHaveCount(6);
      for(const u of universes){
        await page.goto('/'+mode+'/'+u.slug+'/');
        const prelude=page.locator('[data-chapter-prelude]');
        await expect(prelude).toHaveAttribute('data-chapter-prelude',u.slug);
        await expect(prelude).toHaveAttribute('data-chapter-scale',mode);
        const micro=mode==='microcosm',shell=page.locator('[data-world-scale]');
        await expect(page.locator('body')).toHaveAttribute('data-site-scale',micro?'micro':'macro');
        await expect(page.locator('body')).toHaveCSS('background-color',micro?'rgb(240, 244, 246)':'rgba(0, 0, 0, 0)');
        await expect(shell).toHaveAttribute('data-world',u.slug);
        await expect(shell).toHaveAttribute('data-world-scale',micro?'micro':'macro');
        const field=await shell.evaluate(node=>getComputedStyle(node).backgroundImage);
        expect(field).not.toBe('none');fields[mode].add(field);
        await expect(prelude.locator('[data-portal-scale]')).toHaveAttribute('data-portal-scale',mode);
        const portal=prelude.locator('.scale-portal a.action');
        const surface=await portal.evaluate(el=>getComputedStyle(el).backgroundColor);
        if(micro)expect(surface).toBe('rgb(13, 20, 32)');else expect(surface).not.toBe('rgb(13, 20, 32)');
        if(micro){
          const jumps=prelude.getByRole('navigation',{name:'工程阅读入口'});
          for(const id of ['knowledge','mechanisms','architecture']){
            await expect(jumps.locator('a[href="#'+id+'"]')).toHaveCount(1);
            await expect(page.locator('#'+id)).toHaveCount(1);
          }
          await expect(page.locator('#mechanisms')).toHaveCSS('color-scheme','dark');
        }else await expect(prelude.getByRole('navigation',{name:'工程阅读入口'})).toHaveCount(0);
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
    expect(fields.macrocosm.size).toBe(6);expect(fields.microcosm.size).toBe(6);
    const rail=page.getByRole('navigation',{name:'星域导航'});
    await rail.getByRole('link',{name:'Memrix',exact:true}).click();
    await expect(page).toHaveURL(/\/microcosm\/memrix\/$/);
    await page.getByRole('navigation',{name:'尺度跃迁'}).locator('a.action').click();
    await expect(page).toHaveURL(/\/macrocosm\/memrix\/$/);
    await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'星图',exact:true}).click();
    await expect(page).toHaveURL(/\/atlas\/$/);
  });
  test('首页与星图复用物理样式文件，世界入口不加载星图样式',async({page})=>{
    await page.goto('/');
    const link=page.locator('head link[data-shared-atlas]');
    await expect(link).toHaveCount(1);
    const href=await link.getAttribute('href');
    expect(href).toMatch(/\.css$/);
    const response=await page.request.get(href);expect(response.ok()).toBe(true);
    expect(await response.text()).toContain('.space-stage');
    await page.goto('/atlas/');
    await expect(link).toHaveAttribute('href',href);
    await page.goto('/microcosm/appserver/');
    await expect(link).toHaveCount(0);
  });
});
