import {test,expect} from '@playwright/test';
test('首页六枚雕塑复用一个 WebGL 上下文，真实绘制且降级',async({page},testInfo)=>{
  test.skip(testInfo.project.name !== '桌面 Chromium','桌面 GPU 专项');
  // 六章共十八张 GPU 截图；软件渲染 CI 的截图耗时不作为交互帧率阈值。
  test.setTimeout(210_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    window.brandContexts=0;window.brandDraws=0;window.brandPointDraws=0;window.cinemaPointDraws=0;window.brandTrailDraws=0;window.deformationUniforms=[];window.depthUniforms=[];window.rigUniforms=[];window.machiningAttributes=0;window.framingUniforms=[];window.lifeUniforms=[];window.generationUniforms=[];window.packedAttributes=[];window.worldForms=[];window.worldStructureDraws=0;window.worldProtection=[];window.architectureMaterials=[];window.dimensionFields=[];window.layerSpaces=[];window.energyPrograms=new Set();window.dimensionLenses=[];window.radiancePrograms=new Set();window.radianceValues=new Map();window.detailValues=[];
    const names=new WeakMap();
    const locate=WebGL2RenderingContext.prototype.getUniformLocation;
    WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){const location=locate.call(this,program,name);if(location&&this.canvas.classList.contains('brand-webgl')){names.set(location,name);if(name==='uRadiance'){window.radiancePrograms.add(program);window.radianceValues.set(location,undefined);}}return location;};
    const uniform=WebGL2RenderingContext.prototype.uniform1f;
    WebGL2RenderingContext.prototype.uniform1f=function(location,value){if(location&&names.get(location)==='uDeformation')window.deformationUniforms.push(value);if(location&&names.get(location)==='uGeneration')window.generationUniforms.push(value);if(location&&names.get(location)==='uDetail')window.detailValues.push(value);return uniform.call(this,location,value);};
    const uniform4=WebGL2RenderingContext.prototype.uniform4f;
    WebGL2RenderingContext.prototype.uniform4f=function(location,x,y,z,w){
      if(location&&names.get(location)==='uDepth')window.depthUniforms.push([x,y,z,w]);
      if(location&&names.get(location)==='uRig')window.rigUniforms.push([x,y,z,w]);
      if(location&&names.get(location)==='uFraming')window.framingUniforms.push([x,y,z,w]);
      if(location&&names.get(location)==='uForm')window.worldForms.push([x,y,z,w]);
      if(location&&names.get(location)==='uProtection')window.worldProtection.push([x,y,z,w]);
      if(location&&names.get(location)==='uArchitecture')window.architectureMaterials.push([x,y,z,w]);
      if(location&&names.get(location)==='uDimension')window.dimensionFields.push([x,y,z,w]);
      if(location&&names.get(location)==='uLayerSpace')window.layerSpaces.push([x,y,z,w]);
      if(location&&names.get(location)==='uDimensionLens')window.dimensionLenses.push([x,y,z,w]);
      if(location&&names.get(location)==='uRadiance')window.radianceValues.set(location,[x,y,z,w]);
      if(location&&names.get(location)==='uLife')window.lifeUniforms.push([x,y,z,w]);
      return uniform4.call(this,location,x,y,z,w);
    };
    const attrib=WebGL2RenderingContext.prototype.getAttribLocation;
    WebGL2RenderingContext.prototype.getAttribLocation=function(program,name){const value=attrib.call(this,program,name);if(value>=0&&this.canvas.classList.contains('brand-webgl')){if(name==='aFinish')window.machiningAttributes++;if(name==='aEnergy')window.energyPrograms.add(program);}return value;};
    const pointer=WebGL2RenderingContext.prototype.vertexAttribPointer;
    WebGL2RenderingContext.prototype.vertexAttribPointer=function(index,size,type,normalized,stride,offset){
      if(this.canvas.classList.contains('brand-webgl')&&size===3&&type===this.SHORT&&normalized)window.packedAttributes.push(index);
      return pointer.call(this,index,size,type,normalized,stride,offset);
    };
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      if(this.classList.contains('brand-webgl')&&/^webgl/.test(kind)) window.brandContexts++;
      return get.call(this,kind,...args);
    };
    const pointDraw=WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays=function(mode,...args){
      if(this.canvas.classList.contains('brand-webgl')&&mode===this.POINTS){window.brandPointDraws++;if(args[1]===56)window.cinemaPointDraws++;}
      if(this.canvas.classList.contains('brand-webgl')&&mode===this.LINES&&args[1]===576)window.brandTrailDraws++;
      return pointDraw.call(this,mode,...args);
    };
    const draw=WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(this.canvas.classList.contains('brand-webgl')){window.brandDraws++;if(args[0]===this.TRIANGLES&&args[1]===4032)window.worldStructureDraws++;}
      return draw.apply(this,args);
    };
  });
  await page.goto('/');
  await expect(page.locator('.brand-webgl')).toHaveCount(0);
  for(const slug of ['appserver','memrix','framix','fabric','mind','aether']){
    const host=page.locator('#voyage-'+slug+' [data-brand-view]');
    await host.scrollIntoViewIfNeeded();
    await expect(host).toHaveAttribute('data-brand-ready','');
    await expect(host.locator('canvas')).toBeVisible();
    await expect(page.locator('.brand-webgl')).toHaveCount(1);
    const before=await page.evaluate(()=>window.brandDraws);
    const slider=page.locator('#voyage-'+slug+' input[type=range]');
    const beforePoints=await page.evaluate(()=>window.brandPointDraws);
    await slider.fill('0');
    await host.scrollIntoViewIfNeeded();
    await expect(host).toHaveAttribute('data-brand-phase','0.000');
    await expect.poll(()=>page.evaluate(()=>window.brandPointDraws)).toBeGreaterThan(beforePoints);
    await expect.poll(()=>page.evaluate(()=>(()=>{const [far,mid,near,zoom]=window.dimensionFields.at(-1)??[];return far>.8&&mid>0&&near===0&&zoom===1;})())).toBe(true);
    await expect.poll(()=>page.evaluate(()=>{const [f,r,s,z]=window.dimensionLenses.at(-1)??[];return f>.5&&r>0&&s>1&&z<-.15;})).toBe(true);
    const originLens=await page.evaluate(()=>window.dimensionLenses.at(-1));
    await host.screenshot({path:testInfo.outputPath(slug+'-origin-sculpture.png')});
    const beforeTrails=await page.evaluate(()=>window.brandTrailDraws);
    const beforeStructures=await page.evaluate(()=>window.worldStructureDraws);
    await page.evaluate(()=>{window.deformationUniforms.length=0;window.depthUniforms.length=0;window.framingUniforms.length=0;window.lifeUniforms.length=0;window.generationUniforms.length=0;window.worldForms.length=0;window.worldProtection.length=0;/* 材质与尺度 uniform 可能被 Three.js 缓存，保留最近一次实际上传值。 */});
    await slider.fill(String(Number(await slider.getAttribute('max'))/2));
    await host.scrollIntoViewIfNeeded();
    await expect(host).toHaveAttribute('data-brand-phase','0.500');
    await expect.poll(()=>page.evaluate(()=>window.brandTrailDraws)).toBeGreaterThan(beforeTrails);
    await expect.poll(()=>page.evaluate(()=>window.worldStructureDraws)).toBeGreaterThan(beforeStructures);
    await expect.poll(()=>page.evaluate(()=>window.deformationUniforms.some(v=>v>.1))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.generationUniforms.some(v=>v>.1))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.depthUniforms.some(([far,near,scatter,phase])=>far>1&&near<1&&scatter>0&&phase>.95))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.rigUniforms.some(([x,y,z,fill])=>Math.abs(Math.hypot(x,y,z)-1)<.001&&fill>0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.framingUniforms.some(([x,y,aperture,foreground])=>Math.abs(x)<=.18&&Math.abs(y)>.005&&aperture>0&&foreground>0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.lifeUniforms.some(([phase,strength,bands,direction])=>phase>0&&strength>.1&&bands>=2&&Math.abs(direction)===1))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.worldForms.some(([scale,spread,depth,light])=>scale>.8&&spread>.2&&depth>.6&&light>.5))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.worldProtection.some(([x,y,rx,ry])=>Math.abs(x)<=.18&&Math.abs(y)<=.075&&rx>=.06&&ry>=.06))).toBe(true);
    const expectedMaterial={appserver:[15,.56,.38,.90],memrix:[8,.22,.92,.82],framix:[24,.55,.68,.76],fabric:[18,.73,.30,.80],mind:[12,.35,.76,.85],aether:[20,.48,.52,.83]}[slug];
    await expect.poll(()=>page.evaluate(expected=>window.architectureMaterials.at(-1)?.every((v,i)=>Math.abs(v-expected[i])<1e-5)??false,expectedMaterial)).toBe(true);
    await expect.poll(()=>page.evaluate(()=>(()=>{const [far,mid,near,zoom]=window.dimensionFields.at(-1)??[];return Math.abs(far+mid+near-1)<1e-5&&mid>.99&&zoom===1;})())).toBe(true);
    const expectedSpace={appserver:[1.18,.84,1.06,.90],memrix:[.94,1.14,.88,1.06],framix:[1.24,.91,1.18,.82],fabric:[1.12,1.08,1.20,1.12],mind:[.98,.95,1.10,.92],aether:[1.20,1.16,.94,1.02]}[slug];
    expectedSpace[0]*=.96;
    await expect.poll(()=>page.evaluate(expected=>window.layerSpaces.at(-1)?.every((v,i)=>Math.abs(v-expected[i])<1e-5)??false,expectedSpace)).toBe(true);
    await expect.poll(()=>page.evaluate(()=>{const [f,r,s,z]=window.dimensionLenses.at(-1)??[];return f>.5&&r>0&&Math.abs(s-1)<1e-5&&Math.abs(z)<1e-5;})).toBe(true);
    const optical={appserver:[.14,.16,.48,1.02],memrix:[.07,.82,.64,.98],framix:[.10,.42,.32,1.04],fabric:[.08,.12,.58,1.06],mind:[.09,.66,.44,.99],aether:[.12,.30,.54,1.03]}[slug];
    optical[0]*=.86;optical[3]*=.90;
    await expect.poll(()=>page.evaluate(expected=>{const values=[...window.radianceValues.values()].filter(Boolean);return values.filter(v=>v.every((x,i)=>Math.abs(x-expected[i])<1e-5)).length>=3;},optical)).toBe(true);
    await host.screenshot({path:testInfo.outputPath(slug+'-formation-sculpture.png')});
    const formedPointDraws=await page.evaluate(()=>window.cinemaPointDraws);
    await page.evaluate(()=>{window.deformationUniforms.length=0;window.lifeUniforms.length=0;window.generationUniforms.length=0;});
    await slider.fill(await slider.getAttribute('max'));
    await host.scrollIntoViewIfNeeded();
    await expect.poll(()=>page.evaluate(()=>window.brandDraws)).toBeGreaterThan(before);
    await expect(host).toHaveAttribute('data-brand-ready','');
    await expect(host).toHaveAttribute('data-brand-phase','1.000');
    await expect.poll(()=>page.evaluate(()=>window.deformationUniforms.includes(0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.generationUniforms.includes(0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.lifeUniforms.some(([,strength])=>strength===0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.cinemaPointDraws)).toBeGreaterThan(formedPointDraws);
    await expect(host).toHaveAttribute('data-brand-world', /^(orbit|light|time|space|mind|connection)$/);
    await expect(page.locator('#voyage-'+slug+' [data-film-cue]:visible')).toHaveAttribute('data-film-cue','3');
    await expect.poll(()=>page.evaluate(()=>(()=>{const [far,mid,near,zoom]=window.dimensionFields.at(-1)??[];return far===0&&mid>0&&near>.8&&zoom===1;})())).toBe(true);
    await expect.poll(()=>page.evaluate(origin=>{const [f,r,s,z]=window.dimensionLenses.at(-1)??[];return f<origin[0]&&r>0&&s<1&&z>.2;},originLens)).toBe(true);
    await host.screenshot({path:testInfo.outputPath(slug+'-sculpture.png')});
  }
  expect(await page.evaluate(()=>window.brandContexts)).toBe(1);
  expect(await page.evaluate(()=>window.machiningAttributes)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>window.energyPrograms.size)).toBeGreaterThanOrEqual(2);
  expect(await page.evaluate(()=>window.radiancePrograms.size)).toBeGreaterThanOrEqual(3);
  expect(await page.evaluate(()=>window.detailValues.length>0&&window.detailValues.every(v=>[1,.75,.45].some(x=>Math.abs(v-x)<1e-5)))).toBe(true);
  expect(await page.evaluate(()=>new Set(window.packedAttributes).size)).toBeGreaterThanOrEqual(4);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('[data-brand-ready]')).toHaveCount(0);
  await expect(page.locator('#voyage-aether [data-brand-symbol]')).toBeVisible();
});

test('主动演绎可播放并被直接输入立即中断',async({page},testInfo)=>{
  test.skip(testInfo.project.name !== '桌面 Chromium','主动演绎专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#voyage-appserver');
  const chapter=page.locator('#voyage-appserver');
  const slider=chapter.getByRole('slider',{name:'场景进度'});
  await slider.fill('0');
  await chapter.getByRole('button',{name:'自动演绎'}).click();
  await expect(chapter.getByRole('button',{name:'暂停演绎'})).toHaveAttribute('aria-pressed','true');
  await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThan(0);
  await slider.fill('100');
  await expect(chapter.getByRole('button',{name:'自动演绎'})).toHaveAttribute('aria-pressed','false');
  await expect(slider).toHaveValue('100');
  await chapter.getByRole('button',{name:'自动演绎'}).click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(chapter.getByRole('button',{name:'自动演绎'})).toBeDisabled();
});

test('分镜直达与反向还原共享同一三维帧',async({page},testInfo)=>{
  test.skip(testInfo.project.name !== '桌面 Chromium','三维分镜专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#voyage-appserver');
  const chapter=page.locator('#voyage-appserver');
  const host=chapter.locator('[data-brand-view]');
  const buttons=chapter.locator('[data-voyage-seek]');
  await buttons.last().click();
  await host.scrollIntoViewIfNeeded();
  await expect(host).toHaveAttribute('data-brand-phase','1.000');
  await buttons.first().click();
  await host.scrollIntoViewIfNeeded();
  await expect(host).toHaveAttribute('data-brand-phase','0.000');
  await expect(chapter.locator('[data-film-cue]:visible')).toHaveAttribute('data-film-cue','0');
  await expect(buttons.first()).toHaveAttribute('aria-pressed','true');
  await expect(chapter.getByRole('button',{name:'跟随滚动'})).toHaveAttribute('aria-pressed','false');
});

test('五组章节融合复用一个真实 GPU 画布，碎片绘制及回退',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','三维融合专项');
  test.setTimeout(120_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    window.fusionDraws=0;window.traversalPose=[];window.traversalEye=[];window.fusionRadiance=null;
    const names=new WeakMap(),fusionPrograms=new WeakSet(),owners=new WeakMap();const locate=WebGL2RenderingContext.prototype.getUniformLocation;
    WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){const location=locate.call(this,program,name);if(location&&this.canvas.classList.contains('brand-webgl')){names.set(location,name);owners.set(location,program);if(name==='uMix')fusionPrograms.add(program);}return location;};
    const uniform4=WebGL2RenderingContext.prototype.uniform4f;
    WebGL2RenderingContext.prototype.uniform4f=function(location,x,y,z,w){if(names.get(location)==='uTraversal')window.traversalPose=[x,y,z,w];if(names.get(location)==='uRadiance'&&fusionPrograms.has(owners.get(location)))window.fusionRadiance=[x,y,z,w];return uniform4.call(this,location,x,y,z,w);};
    const uniform3=WebGL2RenderingContext.prototype.uniform3f;
    WebGL2RenderingContext.prototype.uniform3f=function(location,x,y,z){if(names.get(location)==='cameraPosition')window.traversalEye=[x,y,z];return uniform3.call(this,location,x,y,z);};
    const draw=WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays=function(mode,first,count){
      if(this.canvas.classList.contains('brand-webgl')&&mode===this.TRIANGLES&&count===720)window.fusionDraws++;
      return draw.call(this,mode,first,count);
    };
  });
  await page.goto('/');
  const cuts=page.locator('[data-voyage-cut]');
  const signatures=[];
  for(const cut of await cuts.all()){
    const before=await page.evaluate(()=>window.fusionDraws);
    await cut.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(cut).toHaveAttribute('data-brand-fusion',/^[a-z]+-[a-z]+$/);
    await expect(cut.locator('canvas')).toBeVisible();
    await expect(page.locator('.brand-webgl')).toHaveCount(1);
    await expect.poll(()=>page.evaluate(()=>window.fusionDraws)).toBeGreaterThan(before);
    await expect.poll(()=>page.evaluate(()=>{const [x,y,z,w]=window.traversalPose,[ex,ey,ez]=window.traversalEye;return Math.abs(x)>.10&&Math.abs(y)>.06&&Math.abs(z)>.02&&w>.08&&Math.abs(ex)>.2&&Math.abs(ey)>.1&&ez>0;})).toBe(true);
    await expect.poll(()=>page.evaluate(()=>{const v=window.fusionRadiance;return v?.length===4&&v.every(Number.isFinite)&&v[0]>=.04&&v[0]<=.15&&v[3]>=.88&&v[3]<=1.07;})).toBe(true);
    const pose=await page.evaluate(()=>window.traversalPose);signatures.push(pose.map(v=>v.toFixed(2)).join(':'));
    const slug=await cut.getAttribute('data-voyage-cut');
    await cut.screenshot({path:info.outputPath('traversal-'+slug+'-sculpture.png'),animations:'disabled'});
  }
  expect(new Set(signatures).size).toBe(5);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('[data-brand-fusion]')).toHaveCount(0);
  await expect(cuts.last().locator('.cut-static')).toBeVisible();
});
