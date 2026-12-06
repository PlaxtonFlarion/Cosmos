import { test, expect } from '@playwright/test';
import { universes } from '../../src/content/universes.ts';
import { knowledgeWorlds, knowledgeHref } from '../../src/content/knowledge-worlds.ts';

test.describe('鲜活知识基座的原生阅读', () => {
  test.use({ javaScriptEnabled: false });
  for (const {slug} of universes) {
    test(slug+' 知识入口、五章阅读与现有实验联通', async ({page}) => {
      await page.goto('/microcosm/');
      const entry=page.getByRole('link', {name: new RegExp(knowledgeWorlds[slug].name)});
      await expect(entry).toHaveAttribute('href',knowledgeHref(slug));
      await entry.click();
      const world=page.locator('[data-knowledge-world="'+slug+'"]');
      await expect(world.getByRole('heading',{name:knowledgeWorlds[slug].name})).toBeVisible();
      const nav=world.getByRole('navigation',{name:'知识章节'});
      await expect(nav.getByRole('link')).toHaveCount(5);
      expect(await nav.evaluate(el=>getComputedStyle(el).display)).toBe('grid');
      expect(await nav.getByRole('link').evaluateAll(links=>links.map(a=>a.getAttribute('href')))).toEqual(knowledgeWorlds[slug].chapters.map(c=>'#knowledge-'+c[0]));
      for(const link of await nav.getByRole('link').all()){
        const box=await link.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);
      }
      await nav.getByRole('link').last().click();
      await expect(page).toHaveURL(new RegExp('#knowledge-'+knowledgeWorlds[slug].chapters.at(-1)[0]+'
      await expect(world).toContainText('非产品内部架构');
      for (const [id,,question,insight] of knowledgeWorlds[slug].chapters) {
        const chapter=world.locator('[data-knowledge-chapter="'+id+'"]');
        if (!(await chapter.getAttribute('open') !== null)) await chapter.locator(':scope > summary').click();
        await expect(chapter.getByRole('heading',{name:question})).toBeVisible();
        await expect(chapter.getByText(insight,{exact:true})).toBeVisible();
      }
      await world.getByRole('link',{name:'在已有实验中观察 ↗'}).click();
      await expect(page).toHaveURL(/#mechanisms$/);
      await expect(page.locator('#mechanisms')).toBeVisible();
    });
  }
});
));
      await expect(world).toContainText('非产品内部架构');
      for (const [id,,question,insight] of knowledgeWorlds[slug].chapters) {
        const chapter=world.locator('[data-knowledge-chapter="'+id+'"]');
        if (!(await chapter.getAttribute('open') !== null)) await chapter.locator(':scope > summary').click();
        await expect(chapter.getByRole('heading',{name:question})).toBeVisible();
        await expect(chapter.getByText(insight,{exact:true})).toBeVisible();
      }
      await world.getByRole('link',{name:'在已有实验中观察 ↗'}).click();
      await expect(page).toHaveURL(/#mechanisms$/);
      await expect(page.locator('#mechanisms')).toBeVisible();
    });
  }
});
