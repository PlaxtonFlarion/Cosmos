import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {universes} from '../../src/content/universes.ts';
import {measureChapterLayout,layoutDifferences} from '../chapter-layout.mjs';

// 独立的 sRGB 实色契约：拒绝半透明、非数值与非 sRGB 色域，不推测底色。
function solidLuminance(color){
  const match=/^(rgba?|color)\((.*)\)$/.exec(color);
  if(!match)return null;
  const [,format,body]=match;
  const srgb=format==='color';
  if(srgb&&!body.startsWith('srgb '))return null;
  const channels=(srgb?body.slice(5):body).trim().split(/[\s,\/]+/);
  if(channels.length!==3&&channels.length!==4)return null;
  const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  const parse=(token,scale)=>{
    const percent=token.endsWith('%'),number=percent?token.slice(0,-1):token;
    return numeric.test(number)?Number(number)/(percent?100:scale):NaN;
  };
  const alpha=channels.length===4?parse(channels[3],1):1;
  const rgb=channels.slice(0,3).map(value=>parse(value,srgb?1:255));
  if(alpha!==1||rgb.some(v=>!Number.isFinite(v)||v<0||v>1))return null;
  return rgb.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
}
function solidContrast(foreground,background){
  const a=solidLuminance(foreground),b=solidLuminance(background);
  return a===null||b===null?null:(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

test('实色光学契约：等价色值与透明异常独立回归',()=>{
  const black='rgb(0, 0, 0)',white='rgb(255, 255, 255)';
  for(const color of [white,'rgba(255,255,255,1)','rgb(100% 100% 100% / 100%)','color(srgb 1 1 1 / 1)']){
    expect(solidContrast(black,color)).toBeCloseTo(21,10);
    expect(solidContrast(color,black)).toBeCloseTo(21,10);
  }
  expect(solidContrast(white,white)).toBe(1);
  expect(solidContrast('rgb(110,72,24)','rgb(245,233,207)')).toBeCloseTo(6.6992533129,8);
  expect(solidContrast('rgb(21,88,108)','rgb(214,238,243)')).toBeCloseTo(6.5738162166,8);
  for(const color of ['rgba(13,20,32,0.996)','rgba(234,224,245,0.016)','color(srgb 1 1 1 / .999)','color(display-p3 1 1 1)','rgb(256 0 0)','rgb(none 0 0)','rgb(0 0)','transparent']){
    expect(solidContrast(white,color),color).toBeNull();
  }
});

// 断点两侧与窄屏同样遵守布局契约；真实导航同时验证返回路径。
for(const width of [320,760,761,1024]){
  test('世界切换坐标与往返导航 '+width,async({page},testInfo)=>{
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'reduce'});
    const reference={},worlds=[],calibrationFields=new Set(),ambientFields=new Set();
    const portalKeys=['.scale-mark','.scale-portal a.action'];
    const pick=layout=>Object.fromEntries(portalKeys.map(key=>[key,layout[key]]));
    const report=()=>writeFile(testInfo.outputPath('responsive-layout.json'),JSON.stringify({browser:testInfo.project.name,width,worlds},null,2));
    async function measure(mode,slug){
      const prelude=page.locator('[data-chapter-prelude]');
      await expect(prelude).toHaveAttribute('data-chapter-prelude',slug);
      await expect(prelude).toHaveAttribute('data-chapter-scale',mode);
      // 每次真实导航后显式恢复并验证静态媒体状态；不能只依赖配置继承。
      await page.emulateMedia({reducedMotion:'reduce'});
      await expect.poll(()=>page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),
        {message:mode+'/'+slug+' 静态媒体前置条件'}).toBe(true);
      const mark=prelude.locator('.scale-mark');
      await expect(mark).not.toHaveAttribute('data-motion-ready','');
      await expect(mark.locator('.brand-symbol')).toHaveCSS('transform','none');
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
      // 采集实际计算样式，不经 Canvas 像素读回或透明度取整。
      // 导航后仅在稳定、不透明的实色状态下计算；异常保留原始颜色以便诊断。
      await page.mouse.move(0,0);
      const readContrast=()=>prelude.locator('.scale-portal').evaluate(portal=>{
        const action=getComputedStyle(portal.querySelector('a.action'));
        const result=[{role:'action',foreground:action.color,background:action.backgroundColor,image:action.backgroundImage,minimum:6}];
        if(portal.dataset.portalScale==='microcosm'){
          const surface=getComputedStyle(portal);
          for(const node of portal.querySelectorAll('.scale-copy .eyebrow,.scale-direction,.scale-note,.scale-actions .text-link')){
            result.push({role:node.className,foreground:getComputedStyle(node).color,background:surface.backgroundColor,image:surface.backgroundImage,minimum:4.5});
          }
        }
        return result;
      });
      let contrast=[];
      try{
        await expect.poll(async()=>{
          contrast=(await readContrast()).map(sample=>({...sample,ratio:solidContrast(sample.foreground,sample.background)}));
          return contrast.filter(sample=>sample.ratio===null||sample.image!=='none');
        },{message:mode+'/'+slug+' 等待真实不透明实色底材',timeout:5000}).toEqual([]);
      }catch(error){
        // 保存失败页面原始样式与既有布局证据，不把失败转换成通过。
        worlds.push({mode,slug,geometry,rim,field,ambient,contrast,stage:'contrast'});
        await report();
        throw error;
      }
      for(const sample of contrast){
        expect.soft(sample.ratio,mode+'/'+slug+' '+sample.role+' 文字对比度').toBeGreaterThanOrEqual(sample.minimum);
      }
      // SVG 图形包围盒不等同于设计画布：以 viewBox 的实际屏幕投影验收留白。
      // 同时记录元素 rect 与内部绘制轮廓，保留三种几何口径的差异证据。
      const composition=await prelude.locator('.scale-mark').evaluate(mark=>{
        const horizon=mark.querySelector('.scale-horizon');
        const symbol=mark.querySelector('.brand-symbol');
        const frame=mark.getBoundingClientRect(),body=symbol.getBoundingClientRect();
        const view=symbol.viewBox.baseVal,ctm=symbol.getScreenCTM();
        if(!ctm||view.width<=0||view.height<=0)throw Error('SVG 设计画布不可测量');
        const corners=[[view.x,view.y],[view.x+view.width,view.y],
          [view.x,view.y+view.height],[view.x+view.width,view.y+view.height]]
          .map(([x,y])=>new DOMPoint(x,y).matrixTransform(ctm));
        const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);
        const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
        const style=getComputedStyle(symbol);
        const ink=symbol.querySelector('.brand-body').getBBox();
        return {
          outer:getComputedStyle(mark,'::before').display,
          horizon:getComputedStyle(horizon).display,
          reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
          transform:style.transform,
          cssWidth:style.width,cssHeight:style.height,
          viewBox:[view.x,view.y,view.width,view.height],
          elementRect:[body.x,body.y,body.width,body.height],
          inkBounds:[ink.x,ink.y,ink.width,ink.height],
          widthRatio:(right-left)/frame.width,
          heightRatio:(bottom-top)/frame.height,
          centerX:(left+right)/2-frame.left-frame.width/2,
          centerY:(top+bottom)/2-frame.top-frame.height/2,
        };
      });
      for(const layer of ['outer','horizon']){
        const label=mode+'/'+slug+' '+layer+' 装饰隔离';
        if(mode==='microcosm')expect.soft(composition[layer],label).toBe('none');
        else expect.soft(composition[layer],label).not.toBe('none');
      }
      expect.soft(composition.reduced,mode+'/'+slug+' 静态验收媒体状态').toBe(true);
      expect.soft(composition.transform,mode+'/'+slug+' 静态主体无外部变换').toBe('none');
      expect.soft(composition.widthRatio,mode+'/'+slug+' 设计画布宽度占比').toBeCloseTo(.7,2);
      expect.soft(composition.heightRatio,mode+'/'+slug+' 设计画布高度占比').toBeCloseTo(.7,2);
      expect.soft(Math.abs(composition.centerX),mode+'/'+slug+' 设计画布水平居中').toBeLessThanOrEqual(1);
      expect.soft(Math.abs(composition.centerY),mode+'/'+slug+' 设计画布垂直居中').toBeLessThanOrEqual(1);
      const bounds=await prelude.evaluate(el=>{
        const header=document.querySelector('header.nav').getBoundingClientRect();
        const coordinate=el.querySelector('.chapter-coordinate').getBoundingClientRect();
        return {overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth,navOverlap:header.bottom-coordinate.top};
      });
      if(!reference[mode])reference[mode]=geometry;
      const differences=layoutDifferences(reference[mode],geometry);
      worlds.push({mode,slug,geometry,bounds,differences,rim,field,ambient,contrast,composition});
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
