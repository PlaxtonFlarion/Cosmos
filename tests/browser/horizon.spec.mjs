import { test, expect } from '@playwright/test';

test('Horizon 真实 WebGL 绘制后显示画布，减少动态效果时停止连续绘制', async ({ page }) => {
  await page.addInitScript(() => {
    window.horizonDraws = 0;
    const original = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (this.canvas.id === 'horizon-sky') window.horizonDraws++;
      return original.apply(this, args);
    };
  });
  // 明确设置并验证真实媒体查询，不能仅依赖项目默认配置。
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  const canvas = page.locator('#horizon-sky');
  await expect(canvas).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.horizonDraws)).toBeGreaterThan(0);
  // 等待初始尺寸及可见性通知稳定，再检查静态模式不持续绘制。
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  const before = await page.evaluate(() => window.horizonDraws);
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  expect(await page.evaluate(() => window.horizonDraws)).toBe(before);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(false);
  await expect.poll(() => page.evaluate(() => window.horizonDraws)).toBeGreaterThan(before + 1);

  // 运行中的动画切换回减少动态效果后也必须停止。
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  const stopped = await page.evaluate(() => window.horizonDraws);
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  expect(await page.evaluate(() => window.horizonDraws)).toBe(stopped);
});

test('Shader 编译失败时隐藏画布并保留可阅读的静态内容', async ({ page }) => {
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
      if (this.canvas.id === 'horizon-sky' && this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER) {
        source += '\nINVALID_HORIZON_SHADER_SYNTAX';
      }
      return original.call(this, shader, source);
    };
  });
  const failed = page.waitForEvent('console', {
    predicate: message => message.text().includes('Horizon 渲染失败，保留静态背景。'),
  });
  await page.goto('/');
  await failed;
  await expect(page.locator('#horizon-sky')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'COSMOS', exact: true, level: 1 })).toBeVisible();
  await expect(page.locator('a.action[href="/macrocosm/"]')).toBeVisible();
});

for (const persisted of [false, true]) {
  test('动态导入期间 pagehide：' + (persisted ? '恢复后挂载' : '离开后不挂载'), async ({ page }) => {
    // 暂停真实模块请求，在导入未完成时注入生命周期事件。
    // 这是受控浏览器事件测试，不代表浏览器实际命中 BFCache。
    let release;
    const blocked = new Promise(resolve => { release = resolve; });
    let markRequested;
    const requested = new Promise(resolve => { markRequested = resolve; });
    await page.route(/\/_astro\/horizon\.[^/]+\.js$/, async route => {
      markRequested(route.request().url());
      await blocked;
      await route.continue();
    });
    await page.addInitScript(() => {
      window.horizonContextAttempts = 0;
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (this.id === 'horizon-sky' && /^webgl/.test(kind)) window.horizonContextAttempts++;
        return original.call(this, kind, ...args);
      };
    });
    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const url = await requested;
      await page.evaluate(persisted => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted })), persisted);
      release();
      // 同一模块的导入完成后再断言，避免仅检查尚未下载的瞬间。
      await page.evaluate(async url => { await import(url); }, url);
      await expect(page.locator('#horizon-sky')).toBeHidden();
      expect(await page.evaluate(() => window.horizonContextAttempts)).toBe(0);
      await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      if (persisted) {
        await expect(page.locator('#horizon-sky')).toBeVisible();
        await expect.poll(() => page.evaluate(() => window.horizonContextAttempts)).toBeGreaterThan(0);
      } else {
        await expect(page.locator('#horizon-sky')).toBeHidden();
        expect(await page.evaluate(() => window.horizonContextAttempts)).toBe(0);
      }
      await expect(page.locator('main h1')).toBeVisible();
    } finally {
      release();
    }
  });
}


test('Horizon 实际绘制的地平线与静态 SVG 裁切构图一致', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      const result = original.apply(this, args);
      if (this.canvas.id !== 'horizon-sky' || window.horizonEdges) return result;
      const w = this.drawingBufferWidth, h = this.drawingBufferHeight;
      if (w < 100 || h < 100) return result;
      // 在实际绘制返回前读取像素，避免默认绘制缓冲区在合成后失效。
      const rows = Math.floor(h * .6);
      const samples = [.1, .5, .9].map(fraction => {
        const x = Math.floor(w * fraction);
        const data = new Uint8Array(11 * rows * 4);
        this.readPixels(x - 5, 0, 11, rows, this.RGBA, this.UNSIGNED_BYTE, data);
        const luminance = Array.from({ length: rows }, (_, row) => {
          let sum = 0;
          for (let i = 0; i < 11; i++) {
            const offset = (row * 11 + i) * 4;
            sum += data[offset] + data[offset + 1] + data[offset + 2];
          }
          return sum / 33;
        });
        let edge = 1;
        for (let i = 2; i < rows; i++) {
          if (luminance[i] - luminance[i - 1] > luminance[edge] - luminance[edge - 1]) edge = i;
        }
        const cover = Math.max(w / 1440, h / 900);
        const refX = .5 + ((x + .5) / w - .5) * w / (1440 * cover);
        const target = (85 + 290 * refX * (1 - refX)) * cover;
        return { edge, target, error: Math.abs(edge - target) };
      });
      window.horizonEdges = { w, h, samples };
      return result;
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(window.horizonEdges))).toBe(true);
  const measured = await page.evaluate(() => window.horizonEdges);
  for (const sample of measured.samples) {
    expect(sample.error, JSON.stringify(measured)).toBeLessThanOrEqual(Math.max(5, measured.h * .01));
  }
});

test('Horizon 观察输入只改变光学视角，首屏和下方结构保持稳定', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const locations=new WeakSet(), focusLocations=new WeakSet();
    const get=WebGL2RenderingContext.prototype.getUniformLocation;
    const set=WebGL2RenderingContext.prototype.uniform2f;
    const setFloat=WebGL2RenderingContext.prototype.uniform1f;
    WebGL2RenderingContext.prototype.uniform1f=function(loc,value){
      if(loc&&focusLocations.has(loc))window.horizonFocus=value;
      return setFloat.call(this,loc,value);
    };
    WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){
      const loc=get.call(this,program,name);
      if(loc&&this.canvas.id==='horizon-sky'&&name==='uLook')locations.add(loc);
      if(loc&&this.canvas.id==='horizon-sky'&&name==='uFocus')focusLocations.add(loc);
      return loc;
    };
    WebGL2RenderingContext.prototype.uniform2f=function(loc,x,y){
      if(loc&&locations.has(loc))window.horizonLook=[x,y];
      return set.call(this,loc,x,y);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  const layout=()=>page.locator('.hero-copy, .horizon-identity, .hero-note, .hero + *').evaluateAll(nodes=>nodes.map(n=>{
    const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
  }));
  const before=await layout();
  const hero=await page.locator('.hero').boundingBox();
  await page.mouse.move(hero.x+hero.width*.8,hero.y+hero.height*.35);
  await expect.poll(()=>page.evaluate(()=>window.horizonLook?.[0]??0)).toBeGreaterThan(.15);
  await expect.poll(()=>page.evaluate(()=>window.horizonLook?.[1]??0)).toBeGreaterThan(.05);
  await expect.poll(()=>page.evaluate(()=>window.horizonFocus??0)).toBeGreaterThan(.2);
  expect(await layout()).toEqual(before);
  await page.evaluate(()=>document.querySelector('.hero').dispatchEvent(new PointerEvent('pointerleave')));
  await expect.poll(()=>page.evaluate(()=>window.horizonFocus)).toBeLessThan(.08);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(()=>page.evaluate(()=>window.horizonLook)).toEqual([0,0]);
  await expect.poll(()=>page.evaluate(()=>window.horizonFocus)).toBe(0);
  await page.mouse.move(hero.x+hero.width*.2,hero.y+hero.height*.4);
  expect(await page.evaluate(()=>window.horizonLook)).toEqual([0,0]);
  expect(await layout()).toEqual(before);
});

test('Horizon 渐显共享渲染时钟，减少动效直接完成且恢复不重播', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const locations=new WeakSet();
    const get=WebGL2RenderingContext.prototype.getUniformLocation;
    const set=WebGL2RenderingContext.prototype.uniform1f;
    window.horizonReveal=[];
    WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){
      const loc=get.call(this,program,name);
      if(loc&&this.canvas.id==='horizon-sky'&&name==='uReveal')locations.add(loc);
      return loc;
    };
    WebGL2RenderingContext.prototype.uniform1f=function(loc,value){
      if(loc&&locations.has(loc))window.horizonReveal.push(value);
      return set.call(this,loc,value);
    };
  });
  await page.goto('/');
  const canvas=page.locator('#horizon-sky');
  await expect(canvas).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.horizonReveal.length)).toBeGreaterThan(1);
  const initial=await page.evaluate(()=>window.horizonReveal.slice());
  expect(initial[0]).toBe(0);
  expect(initial.every((v,i)=>i===0||v>=initial[i-1])).toBe(true);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  const suspended=await page.evaluate(()=>window.horizonReveal.slice());
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  expect(await page.evaluate(()=>window.horizonReveal)).toEqual(suspended);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(()=>page.evaluate(()=>window.horizonReveal.at(-1))).toBe(5);
  await expect(canvas).toHaveCSS('opacity','1');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const final=await page.evaluate(()=>window.horizonReveal);
  expect(final.every((v,i)=>i===0||v>=final[i-1])).toBe(true);
  expect(final.at(-1)).toBe(5);
});

test('Horizon 减少动效关闭瞬息星座光路', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const locations=new WeakSet();
    const get=WebGL2RenderingContext.prototype.getUniformLocation;
    const set=WebGL2RenderingContext.prototype.uniform3f;
    WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){
      const loc=get.call(this,program,name);
      if(loc&&this.canvas.id==='horizon-sky'&&name==='uTrace')locations.add(loc);
      return loc;
    };
    WebGL2RenderingContext.prototype.uniform3f=function(loc,x,y,z){
      if(loc&&locations.has(loc))window.horizonTrace=[x,y,z];
      return set.call(this,loc,x,y,z);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.horizonTrace)).toEqual([0,0,0]);
});

test('Horizon 引力折射仅改变主星局部像素，地平线与正文背景保持不变', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const original=WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(this.canvas.id!=='horizon-sky'||window.horizonLensEvidence)return original.apply(this,args);
      const w=this.drawingBufferWidth,h=this.drawingBufferHeight;
      if(w<100||h<100)return original.apply(this,args);
      const program=this.getParameter(this.CURRENT_PROGRAM);
      const loc=this.getUniformLocation(program,'uLens');
      if(!loc)return original.apply(this,args);
      const previous=this.getUniform(program,loc);
      // 同一帧只改变折射强度，其他时钟、视差、画质和渐显完全相同。
      const k=Math.max(0,Math.min(1,(w/h-.55)/.65)),compact=1-k*k*(3-2*k);
      const samples=[{x:.5+(.39-.5)*(1-.12*compact),y:.9+(.89-.9)*(1-.09*compact)},{x:.5,y:.45},{x:.5,y:.04}].map(({x,y})=>{
        const size=Math.max(12,Math.floor(Math.min(w,h)*.12));
        return {x:Math.max(0,Math.min(w-size,Math.floor(x*w-size/2))),
          y:Math.max(0,Math.min(h-size,Math.floor(y*h-size/2))),size};
      });
      const capture=()=>samples.map(({x,y,size})=>{
        const data=new Uint8Array(size*size*4);
        this.readPixels(x,y,size,size,this.RGBA,this.UNSIGNED_BYTE,data);return data;
      });
      this.uniform1f(loc,0);original.apply(this,args);const before=capture();
      this.uniform1f(loc,1);original.apply(this,args);const after=capture();
      window.horizonLensEvidence=before.map((a,i)=>a.reduce((n,v,k)=>n+Number(v!==after[i][k]),0));
      this.uniform1f(loc,previous);
      return original.apply(this,args);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.horizonLensEvidence?.[0]??0)).toBeGreaterThan(0);
  const evidence=await page.evaluate(()=>window.horizonLensEvidence);
  expect(evidence.slice(1)).toEqual([0,0]);
});

test('Horizon 六星域印记具有独立局部像素证据并保留正文与地平线', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const original=WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(this.canvas.id!=='horizon-sky'||window.horizonSignatureEvidence)return original.apply(this,args);
      const w=this.drawingBufferWidth,h=this.drawingBufferHeight;
      if(w<100||h<100)return original.apply(this,args);
      const program=this.getParameter(this.CURRENT_PROGRAM);
      const loc=this.getUniformLocation(program,'uSignature');
      if(!loc)return original.apply(this,args);
      const previous=this.getUniform(program,loc);
      const size=Math.max(10,Math.floor(Math.min(w,h)*.10));
      const k=Math.max(0,Math.min(1,(w/h-.55)/.65)),compact=1-k*k*(3-2*k);
      const anchors=[[.10,.66],[.22,.80],[.39,.89],[.63,.86],[.79,.76],[.91,.63]]
        .map(([x,y])=>[.5+(x-.5)*(1-.12*compact),.9+(y-.9)*(1-.09*compact)]);
      const samples=[...anchors,[.5,.45],[.5,.04]].map(([x,y])=>({
        x:Math.max(0,Math.min(w-size,Math.floor(x*w-size/2))),
        y:Math.max(0,Math.min(h-size,Math.floor(y*h-size/2)))
      }));
      const capture=()=>samples.map(({x,y})=>{
        const data=new Uint8Array(size*size*4);
        this.readPixels(x,y,size,size,this.RGBA,this.UNSIGNED_BYTE,data);return data;
      });
      this.uniform1f(loc,0);original.apply(this,args);const before=capture();
      this.uniform1f(loc,1);original.apply(this,args);const after=capture();
      window.horizonSignatureEvidence=before.map((a,i)=>a.reduce((n,v,k)=>n+Number(v!==after[i][k]),0));
      this.uniform1f(loc,previous);
      return original.apply(this,args);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.horizonSignatureEvidence?.length??0)).toBe(8);
  const evidence=await page.evaluate(()=>window.horizonSignatureEvidence);
  for(const n of evidence.slice(0,6))expect(n,JSON.stringify(evidence)).toBeGreaterThan(0);
  expect(evidence.slice(6)).toEqual([0,0]);
  // 保留真实绘制证据供人工审查，不将像素变化等同于艺术验收。
  await page.locator('.hero').screenshot({path:test.info().outputPath('horizon-signatures-sculpture.png')});
});

test('Horizon 多层散射只增强天幕低空，远空和地面不受影响', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const original=WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(this.canvas.id!=='horizon-sky'||window.horizonAtmosphereEvidence)return original.apply(this,args);
      const w=this.drawingBufferWidth,h=this.drawingBufferHeight;
      if(w<100||h<100)return original.apply(this,args);
      const program=this.getParameter(this.CURRENT_PROGRAM);
      const loc=this.getUniformLocation(program,'uAtmosphere');
      if(!loc)return original.apply(this,args);
      const previous=this.getUniform(program,loc);
      const cover=Math.max(w/1440,h/900), edge=157.5*cover;
      const samples=[.035,.085,-.045].map(a=>Math.floor(edge+a*900*cover));
      samples.push(h-5);
      const capture=()=>samples.map(y=>{
        const data=new Uint8Array(12*4);
        this.readPixels(Math.floor(w/2)-6,Math.max(0,Math.min(h-1,y)),12,1,this.RGBA,this.UNSIGNED_BYTE,data);
        return data;
      });
      this.uniform1f(loc,0);original.apply(this,args);const before=capture();
      this.uniform1f(loc,1);original.apply(this,args);const after=capture();
      window.horizonAtmosphereEvidence=before.map((a,i)=>a.reduce((n,v,k)=>n+Number(v!==after[i][k]),0));
      this.uniform1f(loc,previous);
      return original.apply(this,args);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.horizonAtmosphereEvidence?.length??0)).toBe(4);
  const evidence=await page.evaluate(()=>window.horizonAtmosphereEvidence);
  expect(evidence[0]).toBeGreaterThan(0);
  expect(evidence[1]).toBeGreaterThan(0);
  expect(evidence.slice(2)).toEqual([0,0]);
  await page.locator('.hero').screenshot({path:test.info().outputPath('horizon-radiance-sculpture.png')});
});

test('Horizon 高频观察输入只消费最新样本，取消事件清除待处理输入',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const locations=new WeakSet();
    const get=WebGL2RenderingContext.prototype.getUniformLocation;
    const set=WebGL2RenderingContext.prototype.uniform2f;
    const draw=WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(this.canvas.id==='horizon-sky'){
        const p=this.getParameter(this.CURRENT_PROGRAM),loc=p&&get.call(this,p,'uLook');
        if(loc)window.horizonDrawnLook=Array.from(this.getUniform(p,loc));
      }
      return draw.apply(this,args);
    };
    WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){
      const loc=get.call(this,program,name);
      if(loc&&this.canvas.id==='horizon-sky'&&name==='uLook')locations.add(loc);
      return loc;
    };
    WebGL2RenderingContext.prototype.uniform2f=function(loc,x,y){
      if(loc&&locations.has(loc))window.horizonLatestLook=[x,y];
      return set.call(this,loc,x,y);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  const stats=await page.evaluate(()=>{
    const hero=document.querySelector('.hero'),rect=hero.getBoundingClientRect();
    const original=hero.getBoundingClientRect.bind(hero);
    window.horizonInputReads=0;
    hero.getBoundingClientRect=()=>{window.horizonInputReads++;return original();};
    const send=(fraction,type='pointermove')=>hero.dispatchEvent(new PointerEvent(type,{
      isPrimary:true,pointerType:'mouse',clientX:rect.left+rect.width*fraction,clientY:rect.top+rect.height*.4,
    }));
    for(let i=0;i<240;i++)send(.1+i%2*.1);
    send(.9);
    return {reads:window.horizonInputReads};
  });
  expect(stats.reads).toBe(0);
  await expect.poll(()=>page.evaluate(()=>window.horizonLatestLook?.[0]??0)).toBeGreaterThan(.35);
  expect(await page.evaluate(()=>window.horizonInputReads)).toBe(1);
  await page.evaluate(()=>{
    const hero=document.querySelector('.hero');
    hero.dispatchEvent(new PointerEvent('pointermove',{isPrimary:true,pointerType:'mouse',clientX:0,clientY:0}));
    hero.dispatchEvent(new PointerEvent('pointercancel',{isPrimary:true,pointerType:'mouse'}));
  });
  await expect.poll(()=>page.evaluate(()=>Math.abs(window.horizonLatestLook?.[0]??1))).toBeLessThan(.08);
  expect(await page.evaluate(()=>window.horizonInputReads)).toBe(1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(()=>page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.horizonDrawnLook)).toEqual([0,0]);
});

test('Horizon 挂起期间尺寸通知不分配缓冲区，恢复补画后终止不可复活',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    window.horizonLifecycleDraws=0;
    const draw=WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(this.canvas.id==='horizon-sky')window.horizonLifecycleDraws++;
      return draw.apply(this,args);
    };
  });
  await page.goto('/');
  const canvas=page.locator('#horizon-sky');
  await expect(canvas).toBeVisible();
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
  await settle();
  const state=()=>canvas.evaluate(c=>({width:c.width,height:c.height,draws:window.horizonLifecycleDraws}));
  const before=await state();
  const viewport=page.viewportSize();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  await page.setViewportSize({width:viewport.width+73,height:viewport.height+29});
  await settle();
  expect(await state()).toEqual(before);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await expect.poll(async()=> (await state()).draws).toBeGreaterThan(before.draws);
  await expect.poll(async()=> (await state()).width).not.toBe(before.width);
  await settle();
  const resumed=await state();
  await settle();
  expect(await state()).toEqual(resumed);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false})));
  await expect(canvas).toBeHidden();
  const stopped=await state();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await page.setViewportSize(viewport);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await settle();
  expect(await state()).toEqual(stopped);
  await expect(canvas).toBeHidden();
  await expect(page.locator('.hero-copy')).toBeVisible();
});

test('Horizon 媒体查询先于 change 通知时，活动帧主动完成静态交接',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const native=window.matchMedia.bind(window);
    window.horizonForcedReduce=false;
    // 独立模拟查询状态先变化而通知尚未送达，避免依赖浏览器事件顺序。
    window.matchMedia=query=>{
      const actual=native(query);
      if(query!=='(prefers-reduced-motion: reduce)')return actual;
      return {
        get matches(){return actual.matches||window.horizonForcedReduce;},
        addEventListener:(...args)=>actual.addEventListener(...args),
        removeEventListener:(...args)=>actual.removeEventListener(...args),
      };
    };
    const draw=WebGL2RenderingContext.prototype.drawElements;
    window.horizonHandoff=[];
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(this.canvas.id==='horizon-sky'){
        const p=this.getParameter(this.CURRENT_PROGRAM);
        const read=name=>this.getUniform(p,this.getUniformLocation(p,name));
        window.horizonHandoff.push({look:Array.from(read('uLook')),focus:read('uFocus'),reveal:read('uReveal'),time:read('uTime')});
      }
      return draw.apply(this,args);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  await page.evaluate(()=>{
    const hero=document.querySelector('.hero'),r=hero.getBoundingClientRect();
    hero.dispatchEvent(new PointerEvent('pointermove',{isPrimary:true,pointerType:'mouse',clientX:r.left+r.width*.9,clientY:r.top+r.height*.3}));
  });
  await expect.poll(()=>page.evaluate(()=>window.horizonHandoff.at(-1)?.look[0]??0)).toBeGreaterThan(.15);
  await page.evaluate(()=>{window.horizonForcedReduce=true;});
  await expect.poll(()=>page.evaluate(()=>{const s=window.horizonHandoff.at(-1);return s&&[...s.look,s.focus,s.reveal];})).toEqual([0,0,0,5]);
  const count=await page.evaluate(()=>window.horizonHandoff.length);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
  expect(await page.evaluate(()=>window.horizonHandoff.length)).toBe(count);
});
