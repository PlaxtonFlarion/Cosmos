/** 浏览器仅引入匹配函数；文档索引在构建期生成。 */
export function matchesGuide(text: string, query: string) {
  const normalized = text.normalize('NFKC').toLocaleLowerCase();
  return query.normalize('NFKC').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean).every(term => normalized.includes(term));
}
