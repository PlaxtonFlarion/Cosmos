/** 依据 57fd865 实测基线设定回归上限，而非网络传输或真机帧率承诺。 */
export const budgets = Object.freeze({
  nonRendererJs: 30 * 1024,
  rendererJs: 150 * 1024,
  totalCss: 12 * 1024,
  maxPageHtml: 24 * 1024,
});

export function budgetViolations(measurements) {
  return Object.entries(budgets).flatMap(([name, limit]) => {
    const value = measurements[name];
    if (!Number.isFinite(value) || value < 0 || value > limit) {
      return [name + ': ' + value + ' bytes，预算 ' + limit + ' bytes'];
    }
    return [];
  });
}
