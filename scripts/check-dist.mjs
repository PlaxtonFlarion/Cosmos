import { access, readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { universes } from '../src/content/universes.ts';

const root = resolve('dist');
const origin = 'https://cosmos.invalid';
const routes = ['/', '/macrocosm/', '/microcosm/', '/atlas/', '/downloads/',
  ...universes.flatMap(({ slug }) => ['/macrocosm/' + slug + '/', '/microcosm/' + slug + '/'])];
const htmlCache = new Map();

async function readHtml(file) {
  if (!htmlCache.has(file)) htmlCache.set(file, await readFile(file, 'utf8'));
  return htmlCache.get(file);
}

async function resolveTarget(url) {
  const pathname = decodeURIComponent(url.pathname);
  const file = resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + sep)) throw new Error('非法站内路径：' + pathname);
  if (pathname.endsWith('/')) {
    const index = resolve(file, 'index.html');
    await access(index);
    return index;
  }
  // 支持无尾部斜杠的文档地址，静态资源仍按实际文件检查。
  try {
    const index = resolve(file, 'index.html');
    await access(index);
    return index;
  } catch {
    await access(file);
    return file;
  }
}

let linkCount = 0;
for (const route of routes) {
  const sourceUrl = new URL(route, origin);
  const file = await resolveTarget(sourceUrl);
  const html = await readHtml(file);
  if (!html.includes('<title>') || !html.includes('id="main"')) {
    throw new Error('缺失页面基本结构：' + route);
  }
  for (const [, href] of html.matchAll(/\bhref="([^"]*)"/g)) {
    const target = new URL(href, sourceUrl);
    if (target.origin !== origin) continue;
    try {
      const targetFile = await resolveTarget(target);
      if (target.hash && targetFile.endsWith('.html')) {
        const anchor = decodeURIComponent(target.hash.slice(1));
        const targetHtml = await readHtml(targetFile);
        const ids = Array.from(targetHtml.matchAll(/\b(?:id|name)="([^"]+)"/g), match => match[1]);
        if (!ids.includes(anchor)) throw new Error('缺失锚点：' + anchor);
      }
      linkCount++;
    } catch (error) {
      throw new Error(route + ' → ' + href + '：' + error.message);
    }
  }
}
console.log('已校验 ' + routes.length + ' 个静态页面及 ' + linkCount + ' 个站内链接。');
