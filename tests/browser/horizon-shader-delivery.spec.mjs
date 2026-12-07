import {test,expect} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';
import {horizonTravelAt} from '../../src/engine/horizon-constellation.ts';
import {compactHorizonShader} from '../../scripts/horizon-shader-delivery.mjs';

test('Horizon 实际交付 Shader 与未压缩源码在同帧逐像素一致',async({page},info)=>{
  const source=readFileSync(new URL('../../src/engine/shaders/horizon.ts',import.meta.url),'utf8');
  const body=s=>s.match(/\x60([^\x60]*)\x60;/)[1];
  const original=body(source),compact=body(compactHorizonShader(source));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const shaderSource=WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource=function(shader,code){
      if(this.canvas.id==='horizon-sky'&&this.getShaderParameter(shader,this.SHADER_TYPE)===this.FRAGMENT_SHADER){
        window.horizonDeliveredSource=code;
      }
      return shaderSource.call(this,shader,code);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeVisible();
  const delivered=await page.evaluate(()=>window.horizonDeliveredSource);
  expect(delivered).toContain(compact);
  expect(delivered).not.toContain(original);
  // 使用真实交付的 Three.js Shader 前缀，只替换原始字面量，排除运行时、时间及 GPU 差异。
  const restored=delivered.replace(compact,original);
  const times=[0,2.6,7.5,10,25.5,28,17.5,37.5,5,15,45,3600,86400,86401,15.25,15.5,15.75,16];
  const travelByTime=Object.fromEntries(times.map(time=>[time,[0,1,2].flatMap(layer=>horizonTravelAt(time,layer))]));
  const evidence=await page.evaluate(({delivered,restored,travelByTime})=>{
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});
    if(!gl)throw Error('缺少 WebGL2');
    const programs=[],shaders=[];
    function compile(type,code){
      const shader=gl.createShader(type);
      if(!shader)throw Error('无法创建 Shader');
      shaders.push(shader);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    function link(vertex,fragment){
      const p=gl.createProgram();
      if(!p)throw Error('无法创建程序');
      programs.push(p);
      gl.attachShader(p,vertex);gl.attachShader(p,fragment);gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    try{
      const vertex=compile(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}');
      const a=link(vertex,compile(gl.FRAGMENT_SHADER,delivered));
      const b=link(vertex,compile(gl.FRAGMENT_SHADER,restored));
      const unprotectedSource=delivered.replace('quietRadiance(cloudLight+starLight,1.-safe)','(cloudLight+starLight)');
      if(unprotectedSource===delivered)throw Error('缺少正文光量保护对照入口');
      const unprotected=link(vertex,compile(gl.FRAGMENT_SHADER,unprotectedSource));
      // 仅冻结时间迁移，保持同一帧的星芒、云层、视差和曝光；独立验证星野流动。
      const stationarySource=delivered.replace('float flowTime=uTime;','float flowTime=0.; travel=vec4(0.);');
      if(stationarySource===delivered)throw Error('缺少星野时间迁移对照入口');
      const stationary=link(vertex,compile(gl.FRAGMENT_SHADER,stationarySource));
      // 仅关闭短曝光延展，保持星位、光学时间、画质及观察输入一致。
      const sharpSource=delivered.replace(/float shutter=[^;]+;/,'float shutter=0.;');
      if(sharpSource===delivered)throw Error('缺少短曝光对照入口');
      const sharp=link(vertex,compile(gl.FRAGMENT_SHADER,sharpSource));
      // 固定机位只输出生产星光层，以排除星云、曝光肩部及地平线对亮度均值的干扰。
      const starSource=delivered.replace('gl_FragColor=vec4(opticalShoulder(color),1.);','gl_FragColor=vec4(starLight,1.);');
      if(starSource===delivered)throw Error('缺少星光层对照入口');
      const starProgram=link(vertex,compile(gl.FRAGMENT_SHADER,starSource));
      // 只绕过星云透射，保留同一时相、像素足迹与三层星位。
      const clearStarSource=starSource.replace(/float veil=[^;]+;/,'float veil=1.;');
      if(clearStarSource===starSource)throw Error('缺少星云透射对照入口');
      const clearStarProgram=link(vertex,compile(gl.FRAGMENT_SHADER,clearStarSource));
      // 保留桌面、手机两种比例，采样使用较小绘制缓冲区，避免软件 WebGL 压垮 CI。
      const wide=innerWidth>innerHeight;
      const [w,h]=wide?[240,150]:[120,260];
      canvas.width=w;canvas.height=h;
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      gl.viewport(0,0,w,h);
      const cases=[
        {time:0,reveal:0,look:[0,0],focus:0,detail:1,trace:[0,0,0],lens:.65,signature:.75},
        {time:2.6,reveal:2.6,look:[.42,-.31],focus:.8,detail:.75,trace:[0,0,0],lens:1,signature:1},
        {time:7.5,reveal:5,look:[-.55,.22],focus:.7,detail:.45,trace:[0,.5,1],lens:1,signature:1},
        {time:10,reveal:5,look:[-.55,.22],focus:.7,detail:.45,trace:[0,1,1],lens:1,signature:1},
        {time:25.5,reveal:5,look:[.3,.6],focus:.4,detail:1,trace:[1,.5,1],lens:1,signature:1},
        {time:28,reveal:5,look:[.3,.6],focus:.4,detail:1,trace:[1,1,.7],lens:1,signature:1},
        {time:17.5,reveal:5,look:[0,0],focus:0,detail:1,trace:[0,0,0],lens:1,signature:1,event:[.5,1,0]},
        {time:37.5,reveal:5,look:[0,0],focus:0,detail:.75,trace:[0,0,0],lens:1,signature:1,event:[.5,1,1]},
      ];
      function draw(program,s,width=w,height=h){
        gl.useProgram(program);
        const f=(name,value)=>gl.uniform1f(gl.getUniformLocation(program,name),value);
        gl.uniform2f(gl.getUniformLocation(program,'uSize'),width,height);
        gl.uniform2f(gl.getUniformLocation(program,'uLook'),...s.look);
        gl.uniform3f(gl.getUniformLocation(program,'uTrace'),...s.trace);
        gl.uniform3f(gl.getUniformLocation(program,'uEvent'),...(s.event??[0,0,0]));
        f('uTime',s.time);gl.uniform4fv(gl.getUniformLocation(program,'uTravel[0]'),travelByTime[s.time]);f('uReveal',s.reveal);f('uFocus',s.focus);f('uDetail',s.detail);
        f('uLens',s.lens);f('uSignature',s.signature);f('uAtmosphere',1);
        gl.drawArrays(gl.TRIANGLES,0,3);
        const out=new Uint8Array(width*height*4);
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,out);
        if(gl.getError()!==gl.NO_ERROR)throw Error('同帧像素读取失败');
        return out;
      }
      const result=cases.map(s=>{
        const left=draw(a,s),right=draw(b,s);
        let different=0,min=255,max=0;
        for(let i=0;i<left.length;i++){
          if(left[i]!==right[i])different++;
          if(i%4!==3){min=Math.min(min,left[i]);max=Math.max(max,left[i]);}
        }
        let eventPixels=0,outsidePixels=0,lookSkyPixels=0,lookGroundPixels=0;
        let quietPixels=0,quietIncrease=0,quietGround=0;
        let flowTiles=[0,0,0,0,0,0],flowGround=0;
        let exposurePixels=0,exposureGround=0,exposureDecrease=0;
        if(s.time===10){
          const crisp=draw(sharp,s);
          for(let i=0;i<left.length;i+=4){
            const delta=[0,1,2].map(k=>left[i+k]-crisp[i+k]);
            if(delta.every(v=>v===0))continue;
            const y=(Math.floor(i/4/w)+.5)/h;
            if(y<=.04)exposureGround++;
            if(y>=.4&&delta.some(v=>v>0))exposurePixels++;
            if(delta.some(v=>v< -1))exposureDecrease++;
          }
        }
        if(s.time===10){
          const still=draw(stationary,s);
          for(let i=0;i<left.length;i+=4){
            if(left[i]===still[i]&&left[i+1]===still[i+1]&&left[i+2]===still[i+2])continue;
            const x=(i/4%w+.5)/w,y=(Math.floor(i/4/w)+.5)/h;
            if(y<=.04)flowGround++;
            if(y>=.45)flowTiles[Math.min(2,Math.floor(x*3))+(y>=.725?3:0)]++;
          }
        }
        if(s.time===10){
          const open=draw(unprotected,s);
          for(let i=0;i<left.length;i+=4){
            const x=(i/4%w+.5)/w,y=(Math.floor(i/4/w)+.5)/h;
            const delta=[0,1,2].map(k=>left[i+k]-open[i+k]);
            if(y<=.04&&delta.some(v=>v!==0))quietGround++;
            if(Math.abs(x-.5)<.2&&Math.abs(y-.52)<.16){
              if(delta.some(v=>v<0))quietPixels++;
              if(delta.some(v=>v>1))quietIncrease++;
            }
          }
        }
        if(s.time===10){
          const leftLook=draw(a,{...s,look:[-1,-1],focus:0});
          const rightLook=draw(a,{...s,look:[1,1],focus:0});
          for(let i=0;i<leftLook.length;i+=4){
            if(leftLook[i]===rightLook[i]&&leftLook[i+1]===rightLook[i+1]&&leftLook[i+2]===rightLook[i+2])continue;
            const y=(Math.floor(i/4/w)+.5)/h;
            if(y<=.04)lookGroundPixels++;
            if(y>=.4)lookSkyPixels++;
          }
        }
        if(s.event){
          const quiet=draw(a,{...s,event:[0,0,0]});
          for(let i=0;i<left.length;i+=4){
            if(left[i]===quiet[i]&&left[i+1]===quiet[i+1]&&left[i+2]===quiet[i+2])continue;
            eventPixels++;
            if((Math.floor(i/4/w)+.5)/h<=.78)outsidePixels++;
          }
        }
        return {time:s.time,pixels:w*h,different,min,max,eventPixels,outsidePixels,lookSkyPixels,lookGroundPixels,quietPixels,quietIncrease,quietGround,flowTiles,flowGround,exposurePixels,exposureGround,exposureDecrease,event:Boolean(s.event)};
      });
      // 固定观察条件，直接使用实际交付 Shader 渲染时序；不把测试相位注入生产运行时。
      const fixed={reveal:5,look:[0,0],focus:0,detail:1,trace:[0,0,0],lens:1,signature:1};
      const sequence=[];
      let previous=null;
      for(const time of [5,15,45,3600,86400,86401]){
        const pixels=draw(a,{...fixed,time});
        if(previous){
          const tiles=[0,0,0,0,0,0];
          let ground=0;
          for(let i=0;i<pixels.length;i+=4){
            if(pixels[i]===previous.pixels[i]&&pixels[i+1]===previous.pixels[i+1]&&pixels[i+2]===previous.pixels[i+2])continue;
            const x=(i/4%w+.5)/w,y=(Math.floor(i/4/w)+.5)/h;
            if(y<=.04)ground++;
            if(y>=.45)tiles[Math.min(2,Math.floor(x*3))+(y>=.725?3:0)]++;
          }
          sequence.push({from:previous.time,to:time,tiles,ground});
        }
        previous={time,pixels};
      }
      // 在一秒内以四个固定间隔复查连续变化，避免仅凭远隔时相判断运动。
      const cadence=[],cadenceTiles=[0,0,0,0,0,0];
      let last=draw(a,{...fixed,time:15});
      for(const time of [15.25,15.5,15.75,16]){
        const pixels=draw(a,{...fixed,time});
        let changed=0,ground=0,delta=0;
        for(let i=0;i<pixels.length;i+=4){
          const difference=Math.abs(pixels[i]-last[i])+Math.abs(pixels[i+1]-last[i+1])+Math.abs(pixels[i+2]-last[i+2]);
          if(!difference)continue;
          const x=(i/4%w+.5)/w,y=(Math.floor(i/4/w)+.5)/h;
          if(y<=.04)ground++;
          if(y>=.45){
            changed++;delta+=difference;
            cadenceTiles[Math.min(2,Math.floor(x*3))+(y>=.725?3:0)]++;
          }
        }
        cadence.push({time,changed,ground,meanDelta:delta/(3*w*(h-Math.ceil(.45*h-.5)))});
        last=pixels;
      }
      // 复用实际三档绘制比例，固定时间与构图，量化天幕星光平均值与恢复后的像素一致性。
      function starFrame(scale,detail){
        const width=Math.round(w*3*scale),height=Math.round(h*3*scale);
        canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);
        const pixels=draw(starProgram,{...fixed,time:15,detail},width,height);
        let sum=0,count=0;
        for(let i=0;i<pixels.length;i+=4){
          if((Math.floor(i/4/width)+.5)/height<.45)continue;
          sum+=pixels[i]+pixels[i+1]+pixels[i+2];count+=3;
        }
        return {width,height,mean:sum/count,pixels};
      }
      const baseline=starFrame(1,1);
      const adaptive=[[1,1],[.82,.75],[.64,.45]].map(([scale,detail])=>{
        const sample=scale===1?baseline:starFrame(scale,detail);
        return {scale,detail,width:sample.width,height:sample.height,mean:sample.mean,ratio:sample.mean/baseline.mean};
      });
      const recovered=starFrame(1,1);
      let roundtrip=0;
      for(let i=0;i<baseline.pixels.length;i++)if(baseline.pixels[i]!==recovered.pixels[i])roundtrip++;
      const clearStars=draw(clearStarProgram,{...fixed,time:15},baseline.width,baseline.height);
      let veilPixels=0,veilIncrease=0,veilGround=0;
      for(let i=0;i<clearStars.length;i+=4){
        const diff=[0,1,2].map(k=>baseline.pixels[i+k]-clearStars[i+k]);
        if(diff.every(v=>v===0))continue;
        const y=(Math.floor(i/4/baseline.width)+.5)/baseline.height;
        if(y<=.04)veilGround++;
        if(diff.some(v=>v<0))veilPixels++;
        if(diff.some(v=>v>1))veilIncrease++;
      }
      // 保存较高分辨率的固定机位连续相位，复用现有 CI 截图归档规则。
      canvas.width=w*2;canvas.height=h*2;
      gl.viewport(0,0,w*2,h*2);
      function luminance(pixels,width,height){
        const center=[],sky=[];
        for(let i=0;i<pixels.length;i+=4){
          const x=(i/4%width+.5)/width,y=(Math.floor(i/4/width)+.5)/height;
          // 8 位显示编码亮度代理，不等同于线性光强或正文 WCAG 对比度。
          const value=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
          if(Math.abs(x-.5)<.2&&Math.abs(y-.52)<.16)center.push(value);
          if(y>=.45)sky.push(value);
        }
        const summary=values=>{
          values.sort((a,b)=>a-b);
          return {mean:values.reduce((sum,v)=>sum+v,0)/values.length,p99:values[Math.floor(.99*(values.length-1))]};
        };
        return {center:summary(center),sky:summary(sky)};
      }
      const frames=[5,15,45].map(time=>{
        const pixels=draw(a,{...fixed,time},w*2,h*2);
        return {time,luminance:luminance(pixels,w*2,h*2),png:canvas.toDataURL('image/png')};
      });
      gl.deleteVertexArray(vao);
      return {parity:result,sequence,frames,adaptive,roundtrip,veilPixels,veilIncrease,veilGround,cadence,cadenceTiles};
    }finally{
      for(const p of programs)gl.deleteProgram(p);
      for(const s of shaders)gl.deleteShader(s);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  },{delivered,restored,travelByTime});
  // 先归档数值证据，即使后续断言失败仍可定位实际光学回归。
  const mastering={parity:evidence.parity,sequence:evidence.sequence,adaptive:evidence.adaptive,
    roundtrip:evidence.roundtrip,veilPixels:evidence.veilPixels,veilIncrease:evidence.veilIncrease,veilGround:evidence.veilGround,
    cadence:evidence.cadence,cadenceTiles:evidence.cadenceTiles,frames:evidence.frames.map(({time,luminance})=>({time,luminance}))};
  const masteringPath=info.outputPath('horizon-mastering.json');
  writeFileSync(masteringPath,JSON.stringify(mastering,null,2));
  await info.attach('horizon-mastering',{path:masteringPath,contentType:'application/json'});
  for(const sample of evidence.cadence){
    expect(sample.changed,JSON.stringify(sample)).toBeGreaterThan(0);
    expect(sample.ground,JSON.stringify(sample)).toBe(0);
  }
  for(const count of evidence.cadenceTiles)expect(count).toBeGreaterThan(0);
  for(const region of ['center','sky']){
    const means=evidence.frames.map(frame=>frame.luminance[region].mean);
    expect(Math.max(...means)-Math.min(...means),region).toBeLessThan(6);
  }
  for(const frame of evidence.parity){
    expect(frame.different,JSON.stringify(frame)).toBe(0);
    expect(frame.max-frame.min).toBeGreaterThan(8);
    if(frame.event){expect(frame.eventPixels).toBeGreaterThan(0);expect(frame.outsidePixels).toBe(0);}
    if(frame.time===10){expect(frame.lookSkyPixels).toBeGreaterThan(0);expect(frame.lookGroundPixels).toBe(0);expect(frame.quietPixels).toBeGreaterThan(0);expect(frame.quietIncrease).toBe(0);expect(frame.quietGround).toBe(0);expect(frame.flowGround).toBe(0);expect(frame.exposureGround).toBe(0);expect(frame.exposureDecrease).toBe(0);for(const count of frame.flowTiles)expect(count).toBeGreaterThan(0);}
  }
  for(const phase of evidence.sequence){
    expect(phase.ground,JSON.stringify(phase)).toBe(0);
    for(const count of phase.tiles)expect(count,JSON.stringify(phase)).toBeGreaterThan(0);
  }
  expect(evidence.roundtrip).toBe(0);
  expect(evidence.veilPixels).toBeGreaterThan(0);
  expect(evidence.veilIncrease).toBe(0);
  expect(evidence.veilGround).toBe(0);
  for(const sample of evidence.adaptive){
    expect(sample.mean,JSON.stringify(sample)).toBeGreaterThan(0);
    expect(sample.ratio,JSON.stringify(sample)).toBeGreaterThan(.65);
    expect(sample.ratio,JSON.stringify(sample)).toBeLessThan(1.35);
  }
  await info.attach('horizon-adaptive-radiance',{body:JSON.stringify({samples:evidence.adaptive,roundtrip:evidence.roundtrip,veilPixels:evidence.veilPixels,veilIncrease:evidence.veilIncrease,veilGround:evidence.veilGround},null,2),contentType:'application/json'});
  for(const frame of evidence.frames){
    expect(frame.png.startsWith('data:image/png;base64,')).toBe(true);
    const path=info.outputPath('horizon-time-'+frame.time+'s-sculpture.png');
    writeFileSync(path,Buffer.from(frame.png.split(',')[1],'base64'));
    await info.attach('horizon-time-'+frame.time+'s',{path,contentType:'image/png'});
  }
  await info.attach('horizon-shader-parity',{body:JSON.stringify(evidence.parity,null,2),contentType:'application/json'});
  const sequencePath=info.outputPath('horizon-time-sequence.json');
  writeFileSync(sequencePath,JSON.stringify(evidence.sequence,null,2));
  await info.attach('horizon-time-sequence',{path:sequencePath,contentType:'application/json'});
});
