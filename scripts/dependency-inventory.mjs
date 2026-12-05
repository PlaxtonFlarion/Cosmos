import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** 仅统计锁文件声明的元数据，不能替代许可证法律审查或实际安装清单。 */
export function dependencyInventory(lock) {
  if (lock.lockfileVersion !== 3 || !lock.packages || !lock.packages['']) throw new Error('需要完整 npm v3 锁文件');
  const packages = Object.entries(lock.packages).filter(([path]) => path !== '').map(([path, entry]) => ({
    path, version: entry.version ?? null, scope: entry.dev === true ? 'development' : 'production-or-shared',
    optional: entry.optional === true, license: entry.license ?? null,
    registry: typeof entry.resolved === 'string' && entry.resolved.startsWith('https://registry.npmjs.org/'),
    integrity: typeof entry.integrity === 'string' && /^sha512-/.test(entry.integrity),
  }));
  return {
    total: packages.length,
    productionOrShared: packages.filter(p => p.scope === 'production-or-shared').length,
    missingLicense: packages.filter(p => !p.license),
    unverifiedRegistryOrIntegrity: packages.filter(p => !p.registry || !p.integrity),
    packages,
  };
}

async function main() {
  const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
  const result = dependencyInventory(lock);
  await mkdir('security-evidence', { recursive: true });
  await writeFile('security-evidence/dependency-inventory.json', JSON.stringify(result, null, 2) + '\n');
  console.log('锁文件包条目：' + result.total + '；生产或共享：' + result.productionOrShared +
    '；缺失许可证：' + result.missingLicense.length + '；来源或完整性待核查：' + result.unverifiedRegistryOrIntegrity.length);
  for (const entry of result.missingLicense) console.log('许可证待核查：' + entry.path + '@' + entry.version);
  for (const entry of result.unverifiedRegistryOrIntegrity) console.log('来源或完整性待核查：' + entry.path + '@' + entry.version);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
