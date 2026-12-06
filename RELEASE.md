# Cosmos P5 发布验收清单

P5 以证据为准，未完成不得进入 P6 或宣称正式发布。不得修改生产 DNS、部署或旧站。

## 已知基线

57fd865 的 CI：53 项单元测试、109 项浏览器通过、3 项按视口策略跳过；17 页、312 个站内链接及脚本入口通过。Gzip：非渲染器 JS 9.95 KiB、Horizon JS 116.80 KiB、全站 CSS 3.29 KiB、最大单页 HTML 12.06 KiB。

7a83898（[CI 47499018077](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47499018077)）：55 项单测、109 项浏览器回归通过（3 项按视口策略跳过），发布专项 9 项通过；102 个页面/视口/浏览器组合通过；四项 Gzip 预算均通过（9.95 / 116.80 / 3.32 / 12.09 KiB）。[截图及计时证据](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47499018077/artifacts/15924022285) 已上传，保留期 14 天；尚未人工审阅截图。

13451c1（[CI 47499805231](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47499805231)）：原有静态质量门禁通过（56 项单测、109 项浏览器通过），发布专项 9 项结构检查通过；axe-core 两视口各发现首页 `label-content-name-mismatch` 严重违规 1 项，12 个章节页各有 `aria-prohibited-attr` 待核查，所有 17 页的 `color-contrast` 均有待核查元素。已实际下载并解析 [无障碍证据](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47499805231/artifacts/15924191995) 与 [依赖报告](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47499805231/artifacts/15924465939)。npm audit 报告 1 critical、3 high、1 low（依赖条目而非独立漏洞数），涉及 Astro、sharp、zod、zod-to-ts、esbuild；建议 Astro 7.4.14 跨主版本升级。当前仍阻断发布。首页标签与章节位置改为可访问文本，待复测；新增只读 CI 候选迁移任务，生成精确锁文件并在全量门禁通过后导出，不自动写入 main。当前依赖版本暂不变，不降低安全阈值；取得候选证据后再单独提交升级。人工对比度仍待验收。

## Renaissance Edition · 发布与人工复核基线

- `4468350` 的 [发布审计 47674436355](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47674436355/job/146160830041)：17 项通过、4 项按策略跳过；三浏览器 × 两视口 × 25 路由共 150 个页面结构组合，无横向溢出、重复 ID 或无标签的可见表单控件。三部知识影片的 18 个跨引擎/视口组合通过。
- [实际截图与无障碍证据](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47674436355/artifacts/15998835830) 已下载并审阅三部影片共 12 张首末帧截图（390/1440 CSS px）。两种视口均可辨认执行核心、消息计数与外部效果；移动端观察热区虚线环与文字叠加较明显，账本回执区和 Outbox 底部确认区偏拥挤。首末帧不代表所有中间相位或动态视觉质量。
- axe 两视口各检查 25 页，均无 violations；各有 25 个页面级 color-contrast 待核查项和 4 个页面级 aria-prohibited-attr 待核查项，后者涉及首页六组场景分镜及三个知识影片直接定位容器。为这些具名容器补充 group 语义后，已下载并解析 [71c5686 发布证据](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47675496151/artifacts/15998187509)：两视口各 25 页无 violations，aria-prohibited-attr 待核查归零；color-contrast 各 25 页仍有待核查，主要涉及渐变背景，不将 incomplete 视为通过。发布审计 17 项通过、4 项按策略跳过。
- [构建产物证据 47674151160](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47674151160/artifacts/15998185665)：非渲染 JS 30,595/30,720 B、WebGL JS 148,874/153,600 B、CSS 12,195/12,288 B、最大 HTML 24,430/24,576 B（Gzip）；四项达标，余量较小。
- [完整 Chromium 回归 47673507839](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47673507839/job/146157881012)：357 通过、3 失败、26 跳过；`832fe81` 已修正离屏几何前提与永久离页原子采样，完整复测仍待结果。后续 [832fe81 安全候选](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47675138516/job/146163071827) 与 [71c5686 普通构建](https://github.com/PlaxtonFlarion/Cosmos/actions/runs/47675496151/job/146164213125) 各 370 项浏览器回归通过、26 项配置跳过，三个已知失败均恢复；末帧停留专项通过。两者均 265 项单测、四项预算通过，发布审计 17 项通过。第五阶段功能回归已恢复，可开始第六阶段有边界的精修；最新组合版本仍须独立完整 CI。

局部视觉修整：未选中观察环改为较低亮度的 #718cab，选中环采用 #bdd5f5 实线，保持 48 CSS px 原始热区、焦点机制及历史证据不变。以源代码中 #263e58、#080f1c 两个参考底色计算，未选中环理论对比度分别为 3.16:1、5.52:1；实际叠层、文字对比度和新截图仍待验收，不能据此宣称 WCAG 合规。

第六阶段 Definitive Edition 的视觉精修优先级：先处理移动端热区与证据文字的视觉分层、回执及确认区域构图，再核查各合法中间历史相位与正反向观察；保留至少 44 CSS px 点击区、可见焦点、唯一事实来源及原四项预算。禁止用删除证据、隐藏交互或降低测试要求换取画面简化。真实设备帧率、人工对比度和生产发布仍未验收。

VI.1 Visual Hierarchy：三个知识影片的事实字幕从摄影变换中移至固定阅读层，Outbox 确认与账本回执/统计采用左右分列；保留原事实、图元信号、摄影锚点、SVG 视口和控制热区。新增固定层及文字边界断言，实际截图、布局及体积待 CI 验证。

VI.2 Spatial Composition：重构持久轨道双核独立基座、发布通道外围框架、账本边界和回执区负空间；移除与真实信号近似的装饰连接及重复回执曲线，保持事实路径、计数、锚点及摄影契约。装饰几何新增边界、非交互及不承载事实的浏览器断言。实际新画面与预算待 CI。

## 自动化验收

- [ ] 最新 main 完整 CI 通过（包含新发布审计任务）。
- [x] 17 页在 Chromium、Firefox、WebKit 的 390/1440 CSS px 视口均通过结构、焦点、布局检查，且无脚本正文可用。
- [x] 四项静态 Gzip 回归预算通过；保留 Horizon 延迟加载门禁。
- [x] 收集截图、导航计时和失败 trace；实验室计时不等同真实用户 p75。
- [ ] 已接入锁定 axe-core 4.14.0，Chromium 两视口全站适用 WCAG 2.2 AA 规则专项，保存所有 violations、incomplete 和通过规则；严重/关键问题门禁。待 npm ci 与最新 CI 实测，修复问题并审查其余结果。结构检查不是完整无障碍审计。
- [ ] 已接入生产 npm audit（high/critical 阻断）与锁文件许可证、来源和完整性清单；待最新 CI 证据、漏洞处理及许可证人工复核，不自动升级破坏性版本。

## 人工与部署验收

- [ ] 检查 17 页桌面和移动端实际画面、六个场景关键帧、字体、焦点、对比度和纯抽象艺术约束。
- [ ] 在代表性真实桌面/移动 GPU 测量渲染帧率、资源释放、长时间运行，记录设备与配置。
- [ ] 核对 Firefox/WebKit 真机或代表设备交互、BFCache 与降低动效；实验室 Chromium 不能替代真机。
- [ ] 确认公开技术文档来源；三章尚未获准公开手册，保留概念标识；不替换旧 Mind 文档或其历史书签。
- [ ] 经授权进行独立预览部署，检查安全响应头、资源、外链和旧地址映射；不切换正式域名。
- [ ] 记录发布审批、提交 SHA、验收结果、剩余风险与回退版本。

## 持续迭代规则

每轮先确认最新 main 与 CI，失败优先修复；从未完成的自动化项选择一个可交付改动，尽量执行测试并提交。人工设备、资料、部署授权等外部依赖不足时，标记阻塞、提出具体所需证据并停止无意义重构。只有全部必要验收项有实际证据后，才将 P5 标记完成。生产发布需单独授权。
