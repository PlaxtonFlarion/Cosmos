# Cosmos · 尺度之外

> 站在地平线，仰望星空。Beyond the Scale.

Cosmos 是六个软件产品的统一公开品牌官网与技术文档入口。Horizon（地平线）仅作为文学与视觉意象，不接入实际业务服务。

## 宇宙六章

| 产品 | 宏观宇宙 |
| --- | --- |
| Memrix | 光的重量 |
| Framix | 时间的形状 |
| Mind | 星辰的自觉 |
| Aether | 群星之间 |
| Fabric | 空间的织物 |
| AppServer | 引力的秩序 |

以上按学习难度由低到高排列；Mind 为现行公开名称，原有 `mind` 路由及历史来源保持兼容。

宏观宇宙讲述品牌故事与设计哲学；微观宇宙介绍技术原理、架构和使用方法。

## 本地开发

使用 Node.js 22 或更高版本。

```bash
npm ci
npm run dev
npm run check
npm run build
node --experimental-strip-types scripts/check-dist.mjs
npx playwright install chromium firefox webkit
npm run test:release
npm run audit:licenses
npm audit --omit=dev --audit-level=high
```

静态构建产物位于 `dist/`。

## 工程结构

- `src/pages`：静态路由，包含可独立访问的宏观与微观宇宙章节。
- `src/content`：公开产品注册表及编辑内容，不得包含私有源码、基础设施信息或凭据。
- `src/components`：共享视觉与语义组件。
- `src/engine`：渐进增强的 WebGL 场景，支持静态降级与减少动态效果。
- `src/styles`：共享设计令牌与样式。

## 部署

Cloudflare Pages 可直接构建本公开仓库：生产分支为 `main`，构建命令为 `npm ci && npm run build`，输出目录为 `dist`。先使用预览域名验收。SoftwareCenter 继续负责软件发布与经批准的公开文档分发。迁移和链接验证完成前，不修改现有生产 DNS 或删除旧站。

## 建设范围

已建立 Horizon 序言、宏观宇宙六章、Atlas 星图和微观宇宙技术导读、检索与离线实验。现阶段技术描述属于编辑摘要，不等同于完整、经验证的使用手册；后续仅导入明确批准的公开资料。不包含任何内网访问、集成或实现。

## 开发规范

详见 [架构设计](ARCHITECTURE.md)、[建设路线](ROADMAP.md)、[质量门禁](QUALITY.md) 和 [协作规范](AGENTS.md)。发布验收见 [RELEASE.md](RELEASE.md)；工程文档与代码注释默认使用简体中文，官方产品名、技术名称及代码标识符保留原文。

## Genesis II · 宇宙创生

六章以独立程序化三维世界、连续尺度、航行镜头和统一光学演绎宏观品牌故事，微观页面提供公开概念导读与离线实验。视觉仅使用天体、晶体、抽象几何及能量场，不使用人物、动物或外部图片；低性能设备和减少动效设置保留可操作的静态路径。阶段状态见建设路线，代码完成不等于生产发布验收。
