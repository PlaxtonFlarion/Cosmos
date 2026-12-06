import {test,expect} from '@playwright/test';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
test.describe('独立图面表达工程边界',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  async function choose(page,chapter,id){
    await page.goto(publishedChapterHref('appserver',chapter));
    const lab=page.locator('[data-living-scene="'+chapter+'"]');
    await lab.locator('input[value="'+id+'"]').check();
    return lab.locator('[data-scene-case]:visible svg');
  }
  test('教学动效区分创建、传递、回执与历史事实',async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    async function motion(svg,kind,duration){
      const node=svg.locator('[data-motion-kind="'+kind+'"]');
      await expect(node).toHaveCount(1);
      const style=await node.evaluate(el=>{
        const s=getComputedStyle(el);
        return {name:s.animationName,duration:s.animationDuration,iterations:s.animationIterationCount};
      });
      expect(style.name).toBe(duration?'engineering-flow':'none');
      if(duration){expect(style.duration).toBe(duration);expect(style.iterations).toBe('1');}
    }
    let svg=await choose(page,'intent-identity','0');
    await motion(svg,'creation','0.36s');
    await page.locator('[data-living-scene="intent-identity"] input[value="1"]').check();
    await motion(page.locator('[data-living-scene="intent-identity"] [data-scene-case]:visible svg'),'history');
    svg=await choose(page,'outbox','resend');
    await motion(svg,'dispatch','0.24s');
    await motion(svg,'receipt','0.32s');
    await page.locator('[data-living-scene="outbox"] input[value="after"]').check();
    svg=page.locator('[data-living-scene="outbox"] [data-scene-case]:visible svg');
    await expect(svg.locator('[data-motion-kind="history"]')).toHaveCount(2);
    expect(await svg.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
    svg=await choose(page,'provider-stream','empty');
    await motion(svg,'history');
    await motion(svg,'dispatch','0.24s');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect.poll(()=>svg.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
  });
  test('CAS 租约有效时不绘制提交，续约截止由模型决定，Fencing 可显式关闭',async({page})=>{
    let svg=await choose(page,'cas','1-1');
    await expect(svg.locator('[data-cas-commit]')).not.toHaveClass(/is-active/);
    svg=await choose(page,'cas','3-1');
    await expect(svg.locator('[data-cas-commit]')).toHaveClass(/is-active/);
    svg=await choose(page,'lease','2-1');
    await expect(svg.locator('[data-renew-extension]')).toHaveAttribute('d','M208 83H320');
    svg=await choose(page,'fencing','1-0');
    await expect(svg.locator('[data-fencing-enabled]')).toHaveAttribute('data-fencing-enabled','false');
  });
  test('持久快照数量、重复投递、审批屏障及外部效果的实际图元',async({page})=>{
    let svg=await choose(page,'checkpoint','crash');
    await expect(svg.locator('[data-durable-snapshot]')).toHaveCount(2);
    svg=await choose(page,'outbox','lost');
    await expect(svg.locator('[data-delivery]')).toHaveCount(1);
    await expect(svg.locator('[data-publish-ack]')).not.toHaveClass(/is-active/);
    svg=await choose(page,'outbox','resend');
    await expect(svg.locator('[data-delivery]')).toHaveCount(2);
    await expect(svg.locator('[data-publish-ack]')).toHaveClass(/is-active/);
    svg=await choose(page,'approval-lifecycle','payload');
    await expect(svg.locator('[data-approval-passage]')).toHaveAttribute('data-approval-passage','false');
    svg=await choose(page,'effect-ledger','blind');
    await expect(svg.locator('[data-effect-particle]')).toHaveCount(2);
    svg=await choose(page,'effect-ledger','proof');
    await expect(svg.locator('[data-effect-particle]')).toHaveCount(1);
  });
  test('压缩必需内容与历史分段，重试分流，遥测不冒充回执',async({page})=>{
    let svg=await choose(page,'context-compaction','summary');
    await expect(svg.locator('[data-context-segment="required"]')).toHaveCount(1);
    await expect(svg.locator('[data-context-segment="history"]')).toHaveCount(1);
    svg=await choose(page,'context-compaction','blocked');
    await expect(svg.locator('[data-context-segment]')).toHaveCount(0);
    svg=await choose(page,'provider-stream','partial');
    await expect(svg.locator('[data-independent-attempt]')).toHaveCount(0);
    svg=await choose(page,'provider-stream','empty');
    await expect(svg.locator('[data-independent-attempt]')).toHaveCount(1);
    svg=await choose(page,'observability','telemetry');
    await expect(svg.locator('[data-observation-kind="receipt"]')).toHaveCount(0);
    svg=await choose(page,'observability','verified');
    await expect(svg.locator('[data-observation-kind="receipt"]')).toHaveCount(1);
  });
});
