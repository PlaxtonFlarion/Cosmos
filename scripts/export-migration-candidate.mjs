import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// 仅在候选完整门禁通过后导出公开 npm 锁文件；不读取环境、凭据或其他文件。
const manifest = JSON.parse(await readFile('package.json', 'utf8'));
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
if (manifest.dependencies.astro !== '7.4.14' || lock.packages['node_modules/astro']?.version !== '7.4.14') {
  throw new Error('候选 Astro 版本不符合预期');
}
for (const [path, entry] of Object.entries(lock.packages)) {
  if (!path) continue;
  if (!entry.resolved?.startsWith('https://registry.npmjs.org/') || !entry.integrity?.startsWith('sha512-')) {
    throw new Error('候选包含非预期来源或缺少完整性：' + path);
  }
}
// 输出带编号的小段与哈希，便于无本地网络的维护者精确恢复文件；原始文件也作为产物上传。
for (const name of ['package.json', 'package-lock.json']) {
  const bytes = await readFile(name);
  const encoded = bytes.toString('base64');
  const chunks = encoded.match(/.{1,1000}/g) ?? [];
  console.log('COSMOS_CANDIDATE ' + name + ' ' + chunks.length + ' ' + createHash('sha256').update(bytes).digest('hex'));
  chunks.forEach((chunk, index) => console.log('COSMOS_CHUNK ' + name + ' ' + index + ' ' + chunk));
}
