# AppServer 教程架构 · Knowledge Architecture

## 职责边界

- 发布身份：`knowledge-publications.ts` 管理已发布章节、观察任务、读数规则与边界；`knowledge-plan.ts` 管理长期规划，`knowledge-navigation.ts` 从真实发布记录导出阅读链接。
- 章节外壳：`KnowledgeChapter` 统一标题、章节内容插槽、旧联合实验入口和阅读导航。
- 独立实验：`KnowledgeScene` 与 `KnowledgeSceneOption` 管理原生单选、唯一可见切面与固定布局。未选中切面保留尺寸，不播放动画。不要增加客户端选择状态或复制模型判断。
- 证据阅读层：`KnowledgeEvidence` 接收原始结论、说明、三项指标标签和对应值，统一生成 HTML 定义列表，保留具名与索引测试标识。不得从指标的颜色或视觉状态反推模型。
- 图形：GenesisVisual、AuthorityTrialVisual、PersistenceVisual、EternityVisual 负责投影已有事实；权威章节的旧事件证据回放继续保留。
- 影片：KnowledgeContinuum 在构建期生成时间轴、导演轨道、摄影与空间证据。knowledge-runtime 只负责观察选择、原生游标与摄影投影，复用 narrative-player 的播放及页面生命周期，不执行工程转换。

## 修改约束

新增或调整案例应先修改合成工程模型，再核对对应图元、结论和读数规则；HTML 指标继续由共享证据组件渲染。既有章节 ID、历史锚点、原生选择器和证据语义不得无故改变。独立切面不等于连续执行；影片回看不是撤销；教学观察真值不等于调用者已知事实。

## 验收

浏览器专项检查模型结果与语义图元；发布审计检查每个独立切面使用唯一的共享证据定义列表、三项指标及阅读顺序。响应式发布验收独立从模型计算期望，核对结论、解释、标签、值和图形无障碍描述，并记录布局、焦点与键盘证据。完整发布以同版本 CI 结果为准；真实辅助技术和设备体验仍需实际测试。

## 交付与后续维护

参见 [Definitive Edition 收口与验收清单](./appserver-definitive-edition.md)。建设范围冻结，后续由真实验收缺陷驱动；不得用不同提交的通过证据替代同版本门禁。
