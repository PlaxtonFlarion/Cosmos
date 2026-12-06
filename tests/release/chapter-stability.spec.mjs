import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {universes} from '../../src/content/universes.ts';
import {measureChapterLayout,layoutDifferences} from '../chapter-layout.mjs';

// 断点两侧与窄屏同样遵守布局契约；真实导航同时验证返回路径。
for(const width of [320,760,761,1024]){
  test('世界切换坐标与往返导航 '+width,async({page},testInfo)=>{
    await page.setViewportSize({width,height:900});
    const reference={},worlds=[],calibrationFields=new Set(),ambientFields=new Set();
    const portalKeys=['.scale-mark','.scale-portal a.action'];
    const pick=layout=>Object.fromEntries(portalKeys.map(key=>[key,layout[key]]));
    const report=()=>writeFile(testInfo.outputPath('responsive-layout.json'),JSON.stringify({browser:testInfo.project.name,width,worlds},null,2));
    async function measure(mode,slug){
      const prelude=page.locator('[data-chapter-prelude]');
      await expect(prelude).toHaveAttribute('data-chapter-prelude',slug);
      await expect(prelude).toHaveAttribute('data-chapter-scale',mode);
      await page.evaluate(()=>document.fonts.ready);
      const geometry=await prelude.evaluate(measureChapterLayout);
      const ambient=await prelude.locator('.scale-portal').evaluate(el=>getComputedStyle(el).backgroundImage);
      if(mode==='macrocosm'){
        expect.soft(ambient,slug+' 深空光晕').toContain('radial-gradient(');
        ambientFields.add(ambient);
      }else expect.soft(ambient,slug+' 微观门户保持纸色').toBe('none');
      const {rim,field}=await prelude.locator('.scale-orbit').evaluate(el=>{
        const style=getComputedStyle(el);
        return {rim:style.borderTopLeftRadius,field:style.backgroundImage};
      });
      if(mode==='microcosm'){
        expect.soft(field,slug+' 校准底纹').not.toBe('none');
        calibrationFields.add(field);
      }else expect.soft(field,slug+' 宏观轨道保持透明').toBe('none');
      expect.soft(rim,mode+'/'+slug+' 门户绘制形态').toBe(mode==='microcosm'?'0px':'50%');
      const bounds=await prelude.evaluate(el=>{
        const header=document.querySelector('header.nav').getBoundingClientRect();
        const coordinate=el.querySelector('.chapter-coordinate').getBoundingClientRect();
        return {overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth,navOverlap:header.bottom-coordinate.top};
      });
      if(!reference[mode])reference[mode]=geometry;
      const differences=layoutDifferences(reference[mode],geometry);
      worlds.push({mode,slug,geometry,bounds,differences,rim,field,ambient});
      await report();
      expect.soft(bounds.overflow,mode+'/'+slug+' 横向溢出').toBeLessThanOrEqual(1);
      expect.soft(bounds.navOverlap,mode+'/'+slug+' 导航重叠').toBeLessThanOrEqual(1);
      expect.soft(differences,mode+'/'+slug+' 同尺度坐标偏差').toEqual([]);
      return geometry;
    }
    await page.goto('/macrocosm/'+universes[0].slug+'/');
    for(const [index,u] of universes.entries()){
      if(index){
        await page.getByRole('navigation',{name:'星域导航'}).getByRole('link',{name:u.name,exact:true}).click();
        await page.waitForURL(url=>url.pathname==='/macrocosm/'+u.slug+'/');
      }
      const macro=await measure('macrocosm',u.slug);
      await page.getByRole('navigation',{name:'尺度跃迁'}).locator('a.action').click();
      await page.waitForURL(url=>url.pathname==='/microcosm/'+u.slug+'/');
      const micro=await measure('microcosm',u.slug);
      const crossScale=layoutDifferences(pick(macro),pick(micro));
      worlds.at(-1).crossScale=crossScale;
      await report();
      expect.soft(crossScale,u.slug+' 双尺度门户偏差').toEqual([]);
      await page.getByRole('navigation',{name:'尺度跃迁'}).locator('a.action').click();
      await page.waitForURL(url=>url.pathname==='/macrocosm/'+u.slug+'/');
      await expect(page.locator('[data-chapter-prelude]')).toHaveAttribute('data-chapter-prelude',u.slug);
      await page.evaluate(()=>document.fonts.ready);
      const returned=await page.locator('[data-chapter-prelude]').evaluate(measureChapterLayout);
      const roundTrip=layoutDifferences(macro,returned);
      worlds.at(-1).roundTrip=roundTrip;
      await report();
      expect.soft(roundTrip,u.slug+' 往返坐标偏差').toEqual([]);
    }
    expect(worlds).toHaveLength(12);
    expect(calibrationFields.size).toBe(6);
    expect(ambientFields.size).toBe(6);
  });
}
