import {test,expect} from '@playwright/test';
import {universes} from '../../src/content/universes.ts';

test.describe('连续星域阅读与原生双尺度导航',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  test('两个目录保留六章、12 个序章使用同一星域轨道和尺度标识',async({page})=>{
    test.setTimeout(90_000);
    const fields={macrocosm:new Set(),microcosm:new Set()},materials={macrocosm:new Set(),microcosm:new Set()},layouts={};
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
        const material=await shell.evaluate(el=>getComputedStyle(el).backgroundColor);
        expect(material).not.toBe('rgba(0, 0, 0, 0)');
        materials[mode].add(material);
        if(micro){
          expect(material).not.toBe('rgb(240, 244, 246)');
          // 微观产品名使用独立字号，不被宏观标题规则覆盖。
          expect(await prelude.locator('h1').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeLessThanOrEqual(64);
        }
        await expect(prelude.locator('[data-portal-scale]')).toHaveAttribute('data-portal-scale',mode);
        // 同尺度切换时逐项对齐页面坐标，不依赖截图主观判断。
        await page.evaluate(()=>document.fonts.ready);
        const layout=await prelude.evaluate(el=>{
          const selectors=['.chapter-coordinate','.chapter-rail','.chapter-opening-copy>.eyebrow','h1','.chapter-translation','.chapter-manifesto','.chapter-opening-story,.chapter-concepts','.art-signature,.world-jumps','.scale-mark','.scale-portal a.action'];
          return Object.fromEntries(selectors.map(selector=>{
            const {x,y,width,height}=el.querySelector(selector).getBoundingClientRect();
            return [selector,[x+scrollX,y+scrollY,width,height]];
          }));
        });
        if(!layouts[mode])layouts[mode]=layout;
        for(const [selector,values] of Object.entries(layout)){
          values.forEach((value,i)=>expect(Math.abs(value-layouts[mode][selector][i]),mode+' '+u.slug+' '+selector+' ['+i+']').toBeLessThanOrEqual(1));
        }
        if(micro&&(await page.viewportSize()).width>760){
          layout['.scale-mark'].forEach((value,i)=>expect(Math.abs(value-layouts.macrocosm['.scale-mark'][i]),u.slug+' 双尺度 Logo ['+i+']').toBeLessThanOrEqual(1));
        }
        const portal=prelude.locator('.scale-portal a.action');
        const surface=await portal.evaluate(el=>getComputedStyle(el).backgroundColor);
        if(micro)expect(surface).toBe('rgb(13, 20, 32)');else expect(surface).not.toBe('rgb(13, 20, 32)');
        // 实际计算前景与背景，不以源文件色值代替浏览器级联结果。
        const contrast=()=>portal.evaluate(el=>{
          const style=getComputedStyle(el);
          const luminance=value=>value.match(/[\d.]+/g).slice(0,3).map(v=>Number(v)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
          const colors=[luminance(style.color),luminance(style.backgroundColor)].sort((a,b)=>b-a);
          return (colors[0]+.05)/(colors[1]+.05);
        });
        expect(await contrast()).toBeGreaterThanOrEqual(4.5);
        await portal.focus();expect(await contrast()).toBeGreaterThanOrEqual(4.5);await portal.blur();
        if(micro){
          const jumps=prelude.getByRole('navigation',{name:'工程阅读入口'});
          for(const id of ['knowledge','mechanisms','architecture']){
            await expect(jumps.locator('a[href="#'+id+'"]')).toHaveCount(1);
            await expect(page.locator('#'+id)).toHaveCount(1);
          }
          await expect(page.locator('#mechanisms')).toHaveCSS('color-scheme','dark');
        }else await expect(prelude.getByRole('navigation',{name:'工程阅读入口'})).toHaveCount(0);
        const heading=prelude.locator('h1');
        await expect(heading).toHaveText(mode==='macrocosm'?u.title:u.name);
        if(!micro&&u.slug==='appserver'&&(await page.viewportSize()).width===1440){
          const lines=await heading.evaluate(el=>el.getBoundingClientRect().height/parseFloat(getComputedStyle(el).lineHeight));
          expect(lines).toBeLessThanOrEqual(1.05);
        }
        const navClear=await prelude.evaluate(el=>document.querySelector('header.nav').getBoundingClientRect().bottom<=el.querySelector('.chapter-coordinate').getBoundingClientRect().top);
        expect(navClear,u.slug+' '+mode+' 导航与序章不重叠').toBe(true);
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
    expect(new Set([...materials.macrocosm,...materials.microcosm]).size).toBe(12);
    const rail=page.getByRole('navigation',{name:'星域导航'});
    await rail.getByRole('link',{name:'Memrix',exact:true}).click();
    await expect(page).toHaveURL(/\/microcosm\/memrix\/$/);
    await page.getByRole('navigation',{name:'尺度跃迁'}).locator('a.action').click();
    await expect(page).toHaveURL(/\/macrocosm\/memrix\/$/);
    await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'星图',exact:true}).click();
    await expect(page).toHaveURL(/\/atlas\/$/);
  });
  test('宏观展厅与微观索引保持不同布局，星图样式仍可用',async({page})=>{
    await page.goto('/macrocosm/');
    const directory=page.locator('[data-chapter-index]');
    if((await page.viewportSize()).width>760)await expect(directory).toHaveCSS('display','grid');
    await page.goto('/microcosm/');
    await expect(directory).toHaveCSS('display','block');
    // 无脚本状态下仅验证静态星图；交互星图由既有专项覆盖。
    await page.goto('/atlas/');
    await expect(page.locator('#atlas-map')).toHaveCSS('position','relative');
  });
});
