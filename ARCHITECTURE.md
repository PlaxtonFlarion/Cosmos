# Cosmos 架构设计

## 权威来源与系统边界

Cosmos 负责公开品牌叙事、视觉呈现、路由与共享渲染。六个产品各自维护技术事实和运行时代码。SoftwareCenter 负责软件发布与经批准的公开文档快照。Horizon 仅是通用叙事视角，首页使用独立的艺术序章徽记和 HORIZON 字标；全局导航与站点身份始终为 Cosmos，不新增 Horizon 产品路由、下载或技术承诺。禁止导入内网 URL、截图、代码、内部名称、凭据、部署细节或服务集成。

## 静态站点

Astro 构建静态 HTML，所有章节路由由类型化注册表生成。禁用 JavaScript 时，核心体验仍可使用。Horizon 的叙事过渡使用原生锚点和静态 GravityGateway 组件，首章名称、序号与目标路由来自现有注册表，不引入第二个渲染器或重复路由。WebGL 只是可选视觉增强，不承担导航职责。渲染器限制像素预算，在离开视口或页面隐藏时暂停，遵守减少动态效果偏好并释放 GPU 资源。每个场景都应提供静态降级方案。Horizon 先呈现 HTML、独立轻量 SVG 星空及 CSS 渐变备用背景（素材加载失败仍有背景），进入视口后才动态加载 Three.js 场景；静态 SVG 与动态 Shader 采用同一参考画布（1440×900）、底部对齐的 cover 裁切及地平线曲线；绘制回归检查实际像素边缘。星云与星野使用参考画布坐标，星云保留两次 FBM 采样，星野采用三层固定位置与局部缓慢闪烁，避免改变渲染生命周期。Canvas 首次完成绘制前保持隐藏，加载或渲染异常、上下文丢失及销毁时回到静态背景。页面引导通过独立 Horizon 挂载前控制器管理按需加载：离屏、后台或 BFCache 挂起时延迟挂载，非持久化 pagehide 后忽略迟到模块；成功挂载前清理引导监听器，场景模块独立管理已挂载的渲染生命周期。Shader 编译及链接诊断通过 Three.js 回调记录，在当前绘制返回后统一降级与释放资源。CI 使用 Chromium 软件 WebGL 检验实际绘制及故障降级，不将软件渲染结果作为真实 GPU 性能证据。

AppServer 五阶段叙事采用独立的内容模块 `src/content/gravity-stages.ts` 和静态 `GravityStages` 组件，宏观路由仅负责按章节组合；阶段标识与顺序由单元测试保护，原生 details/summary 保留无脚本键盘交互。`GravityField` 使用独立纯数学模块 `src/engine/gravity-field.ts` 在构建期生成五种确定性星尘与轨道 SVG，内容层与视觉模型不相互依赖，由组件以阶段标识组合。画面随原生折叠交互显示，不需客户端脚本、WebGL 或动画；保留为时间轴的静态参考。`gravityFieldAt` 在固定粒子与轨道槽位之间执行纯进度插值；`GravityTimeline` 复用同一 SVG 组件并在原生滑块输入时更新属性。减少动态效果时使用五个关键帧并禁用播放。独立的 `narrative-playback.ts` 接收帧调度与绘制回调，单次播放的目标时长为 16 秒；主动播放才启动帧循环，暂停取消待执行帧并拒绝过期回调。手动定位、离屏、后台、BFCache 挂起及减少动效均暂停，返回后不自行恢复；非持久化 pagehide 取消监听器与观察器；未初始化或无脚本时隐藏时间轴，原有图文完整可读。双层固定远景星野与局部冷暖背景不进入帧循环；核心光晕半径及能量由纯进度模型连续映射，SVG 渐变按静态阶段和时间轴隔离标识。逐帧绘制仅在量化属性变化时写入 DOM。视觉精修增加单位盘径向光学渐变及 96 个确定性星尘纹理点（合并为单一静态 SVG path）；盘面大小、倾角与强度通过原关键帧插值，帧循环仅增加盘面 transform 与 opacity 两个属性更新，不增加独立粒子循环或滤镜。静态参考与时间轴共用盘面变换。共享部分由第二个真实场景验证后提取。

Memrix 采用独立的 `light-stages.ts`、纯数学 `light-field.ts` 与 `LightStages` / `LightField` 组件，通过发光、传播、衰减、观测四个关键画面表现定向波前和接收端。复用静态 HTML 与 SVG 的技术路径而非引力几何；无脚本阅读及键盘展开优先。`lightFieldAt` 以固定五个波前槽位插值；`LightTimeline` 与 `GravityTimeline` 共同调用 `narrative-timeline.ts`，统一帧调度、滑块、主动播放、可见性及动效偏好；场景绘制回调仅返回阶段标题。Memrix 的滑块使用 300 刻度以精确表达三个等分区间，界面显示归一化百分比。Memrix 精修采用纯函数 `lightOptics` 将既有光束终点、能量与接收端透明度映射为连续光束包络、冷暖渐变及接收光晕半径；静态参考与时间轴共用几何。每帧新增包络 d、opacity 和接收光晕 r 三个属性更新，保持五个波前槽位及原播放生命周期，不新增滤镜或帧循环。Horizon WebGL 生命周期暂不合并。

Framix 采用 `time-stages.ts`、纯数学 `time-field.ts` 及独立 TimeField/TimeTimeline/TimeStages 组件，固定六个切片，光点沿折线轨迹连续插值，回溯阶段反向移动。复用已有时间轴运行时及 300 刻度；静态画面不依赖客户端脚本。各叙事章节共用 `src/styles/narrative.css`，由宏观详情路由引入，保留原场景选择器与可访问名称；各 SVG 场景画面样式独立。

Fabric 采用 `fabric-stages.ts`、`space-field.ts` 与 SpaceField/SpaceTimeline/SpaceStages，固定 20 个节点与 31 条边，通过折叠、汇聚、交织、成形表现抽象空间结构。四章共享纯数学 `narrative-progress.ts`，统一关键帧定位、边界钳制与平滑插值，不共享场景几何；Fabric 继续复用已有播放、生命周期及样式契约。

ProxyMind 采用 `mind-stages.ts`、`mind-field.ts` 与 MindField/MindTimeline/MindStages，通过四组固定光路的强度变化表达感知、推演、决策、行动，并保留抽象授权边界；不描述真实代理内部推理。各叙事章节复用 `NarrativeControls.astro` 的原生滑块、阶段刻度、播放按钮及可访问标签，保持既有章节 ID 和选择器；场景几何、绘制回调与静态内容仍独立，保留 `/macrocosm/mind/` 和 `/microcosm/mind/` 路径。

Aether 采用 `aether-stages.ts`、`connection-field.ts` 与 ConnectionField/ConnectionTimeline/ConnectionStages，六颗固定星辰与七条二次曲线通路表现孤立、发现、连接、协同。连续模型使用二次曲线前段及同一端点作为信号前沿，不将艺术拓扑作为设备接入承诺。六个产品章节共享进度、播放、生命周期、控件及样式；Horizon 保持独立序章。跨章节控件测试覆盖六章，静态图文保留无脚本入口。

Atlas 星图由内容层 `atlas-layout.ts` 基于现有产品注册表生成百分比坐标、稳定锚点、双尺度 URL 与阅读顺序连线；几何布局仅表示艺术旅程。`StarAtlas.astro` 使用装饰性 SVG 与真实 HTML 星域链接，原生片段导航及 `:target` 高亮提供可分享的选择状态，星域详情保留宏观、微观及返回星图链接。无需脚本、WebGL 或额外动画循环，复用原有 `/atlas/`，宏观总览增加入口。

`chapter-links.ts` 统一星图与同章双尺度地址；`ScalePortal.astro` 在十二个宏微观详情页提供原生同章跃迁与精确星域返回入口。Horizon 和 Atlas 复用 `HorizonEmblem.astro` 的同一艺术徽记作为静态视觉锚点，序章保留首章入口并增加星图直达，Atlas 提供返回地平线链接。a2be598 的浏览器 CI 在连续导航时出现点击拦截与超时，暂撤除跨文档 CSS View Transitions 的启用规则及共享过渡标识；保留原生 HTML 链接与已有场景生命周期。恢复跨文档动画前须在真实导航、正常与减少动效、桌面与移动端均证明不会阻断交互。

四章视觉精修在既有场景纯模型上扩展：Framix 的 `timeTrail` 沿同一折线生成可逆残影，静态切片增加侧面光学层（每帧新增 2 个属性）；Fabric 的 `spaceSurface` 将 12 个网格面按奇偶合并为两条路径，沿原节点变形（3 个属性）；ProxyMind 的 `mindOptics` 以星核半径、授权边界光学强度及接收光晕表达不同叙事阶段（3 个属性）；Aether 的 `connectionLights` 以信号前沿计算六颗星的光晕强度（6 个属性）。上述数值均为艺术参数，静态参考与时间轴共用几何或光学映射，保持现有槽位、减少动效、生命周期与无脚本入口，不新增渲染器、独立动画或实时滤镜。

## 微观宇宙技术知识中心

微观内容从产品品牌注册表分离为 `microcosm-schema.ts`（类型与公开来源白名单）、`microcosm-guides.ts`（原创导读与公开发布清单）、`microcosm-catalog.ts`（同源目录与稳定锚点）及独立 `microcosm-search.ts`（浏览器仅加载匹配逻辑）。Memrix、Framix、ProxyMind 采用 SoftwareCenter 的固定文档修订，提交 SHA 不等同于软件版本；AppServer、Fabric、Aether 暂无独立获准公开手册，仅展示明确标注的通用工程概念。ProxyMind 保留原站和公开源文档链接，参考目录来自发布清单，不复制完整正文或替换旧站。页面组合 `MicroGuide`、`MicroSearch`、`MicroLab`，保留 17 个基础路由与无脚本内容。全文检索覆盖本站导读正文、命令和参考摘要，外部手册全文继续由原站维护。小规模目录先使用无依赖客户端过滤，未来正文规模扩大再评估 Pagefind。六个离线实验仅使用合成参数，纯函数 `micro-labs.ts` 与渲染、内容独立；不运行命令、不访问模型、设备或网络，不收集用户输入。

## 模块依赖约束

内容层仅依赖内容层；Shader 和纯渲染规则仅依赖纯逻辑模块；渲染场景可依赖引擎内部模块及 Three.js，但不得反向依赖内容、页面或布局。使用现有 TypeScript 解析器检查内容与引擎的静态导入、重导出、动态导入及循环依赖，纳入现有单元测试门禁。此检查不等同于完整 Astro 页面依赖图或 DOM 全局变量纯度检查，新增边界随真实场景演进。

## 发布验收架构

`site-routes.ts` 为静态门禁、响应式回归及跨浏览器发布审计提供统一路由清单；独立历史地址测试防止误删。`asset-budgets.mjs` 管理四项 Gzip 回归预算，使用已测基线设定上限。主内容锚点可程序化聚焦，所有原生表单控件具有统一焦点提示。宏观详情页使用穷尽类型的场景映射，保持路由与具体几何分离。独立发布验收任务使用现有 Playwright，在三种浏览器及两种视口收集结构、键盘、布局、真实截图与导航计时；不将实验室计时视为真实用户指标。发布专项使用精确锁定的 axe-core 开发依赖，在 Chromium 两视口遍历共用路由清单，逐页保存 WCAG 适用规则的通过、违规与需人工检查结果；严重和关键违规阻断，外部完整 WCAG 合规仍需人工复核。独立依赖审计任务保存 npm audit 生产依赖漏洞 JSON 与锁文件来源/许可证清单，不进入生产 JS。详见 RELEASE.md。

## 发布

公开的 Cosmos 仓库可直接连接 Cloudflare Pages，减少重复源码和构建产物。先进行预览部署，正式域名切换前验证旧链接重定向。SoftwareCenter 仍然是公开软件发布来源。

## 后续质量门禁

锁定依赖版本，通过类型检查和静态构建，再验证桌面与移动端真实浏览器、键盘导航、对比度、减少动态效果和 WebGL 降级。替换现有 Mind 网站前，迁移公开文档并记录来源版本，保留历史锚点。初始里程碑不迁移正式域名或删除旧站。
