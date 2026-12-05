import { publicSource, type ProductGuide, type ProductSlug } from './microcosm-schema.ts';

/** 原创导读与公开事实分离；完整正文继续由发布仓库维护。 */
export const productGuides = {
  appserver: {
  "status": "concept-only",
  "architecture": [
    "任务意图",
    "状态记录",
    "执行与结果",
    "恢复与核对"
  ],
  "guides": [
    {
      "id": "reliable-execution",
      "title": "可靠执行：状态与恢复",
      "summary": "通用的状态机、幂等与故障恢复学习路径。",
      "paragraphs": [
        "任务身份应与执行尝试分开。持久化记录使故障恢复时可以先核对已完成的效果，再决定是否重试。",
        "这是通用工程设计示例，尚无获准公开的 AppServer 产品手册，不能据此推断实际 API、存储或部署方式。"
      ],
      "steps": [
        "为任务定义稳定身份与可观察状态。",
        "用合成数据模拟重复请求与中断。",
        "核对结果，避免重复执行产生额外效果。"
      ]
    }
  ]
},
  memrix: {
  "status": "public-summary",
  "architecture": [
    "选择目标",
    "采样或读取追踪",
    "指标分析",
    "结构化报告"
  ],
  "guides": [
    {
      "id": "getting-started",
      "title": "快速开始与性能采样",
      "summary": "安装、帮助、目标应用采样与报告输出。",
      "paragraphs": [
        "公开手册介绍 Windows、macOS 的安装与命令行入口；内存和 I/O 采样使用 --storm，帧时序分析使用 --sleek。",
        "报告生成支持 --forge。采样结果需要结合测试条件和基线解释，不应仅凭单次增长判断内存泄漏。"
      ],
      "steps": [
        "从 SoftwareCenter 发布页获取适合平台的安装包，核对来源。",
        "使用 --help 查看安装版本的参数；确保测试目标和设备已获授权。",
        "选择目标包名执行采样，保存输出与测试条件，按手册生成报告。"
      ],
      "commands": [
        "memrix --help",
        "memrix --storm --focus com.example.app",
        "memrix --forge output"
      ],
      "source": publicSource("Assets/Memrix/README.md")
    },
    {
      "id": "metrics",
      "title": "指标与趋势参考",
      "summary": "内存、I/O、帧率、采样与趋势分析。",
      "paragraphs": [
        "公开手册列出 Android SDK Platform-Tools 和 Perfetto 等工具，以及采样、趋势拟合与结构化报告能力。",
        "--focus 用于指定目标，--imply 用于选择设备，--scene 用于任务目录。具体参数以当前安装版本帮助和公开手册为准。"
      ],
      "steps": [
        "记录测试设备、应用版本、采样间隔和场景。",
        "对比相同条件下的重复采样，而非不同条件的单点结果。"
      ],
      "commands": [
        "memrix --help"
      ],
      "source": publicSource("Assets/Memrix/README.md")
    }
  ]
},
  framix: {
  "status": "public-summary",
  "architecture": [
    "视频输入",
    "帧处理",
    "视觉分析",
    "证据与结果"
  ],
  "guides": [
    {
      "id": "getting-started",
      "title": "快速开始与视频分析",
      "summary": "使用 --video 解析视频，理解帧级证据与时序。",
      "paragraphs": [
        "公开手册介绍视频处理、视觉特征分析与多平台命令行入口；--video 接受视频文件路径，--stack 用于组织多个视频任务目录。",
        "示例使用虚构文件名；命令仅供复制到本地终端，本站不执行程序或上传视频。"
      ],
      "steps": [
        "从正式发布页下载适合平台的安装包，核对来源。",
        "用 --help 确认当前版本参数，再准备经授权的本地视频。",
        "执行视频分析，检查输出并记录输入视频的帧率和时间基准。"
      ],
      "commands": [
        "framix --help",
        "framix --video \"sample.mp4\"",
        "framix --stack \"sample-task\""
      ],
      "source": publicSource("Assets/Framix/README.md")
    },
    {
      "id": "timing",
      "title": "帧与耗时测量",
      "summary": "时间序列、帧索引、关键事件与跨视频对比。",
      "paragraphs": [
        "公开手册描述帧处理、视觉特征提取和视频任务组织。时间分析需要明确帧率、起止事件与采样误差。",
        "恒定帧率下可用帧差估计时间；可变帧率应以实际时间戳为准。本页的实验属于通用教学模型。"
      ],
      "steps": [
        "选择可识别的开始和结束事件。",
        "核对帧率或时间戳，记录事件位置。",
        "重复分析并保留证据，不把估算值当成设备实测结果。"
      ],
      "source": publicSource("Assets/Framix/README.md")
    }
  ]
},
  fabric: {
  "status": "concept-only",
  "architecture": [
    "输入",
    "表示与计算",
    "隔离执行",
    "结果核对"
  ],
  "guides": [
    {
      "id": "semantic-space",
      "title": "语义空间与隔离计算",
      "summary": "通用向量相似度、执行隔离与资源约束。",
      "paragraphs": [
        "向量表示可用于比较对象的方向相似度；相似不等于事实相同。计算任务还应明确资源限制、输入输出与隔离边界。",
        "尚无获准公开的 Fabric 独立产品手册；本页不承诺实际模型、接口或云服务能力。"
      ],
      "steps": [
        "构造两组不含真实数据的向量。",
        "调整方向并观察余弦相似度。",
        "记录实验输入和结果，区分概念验证与实际服务。"
      ]
    }
  ]
},
  mind: {
  "status": "public-summary",
  "architecture": [
    "用户意图",
    "模型与工具选择",
    "授权检查",
    "执行与观察"
  ],
  "guides": [
    {
      "id": "getting-started",
      "title": "安装与第一条只读任务",
      "summary": "npm 安装、配置模型、诊断与单次执行。",
      "paragraphs": [
        "公开入门页要求 Node.js 18 或更新版本、npm 与可用的模型 Provider。模型、服务地址和凭据需要匹配。",
        "公开文档说明 mind doctor 执行本地只读检查；单次执行默认只读沙箱，实际权限以安装版本和配置为准。"
      ],
      "steps": [
        "确认 Node.js、npm 与可用的模型服务。",
        "安装 CLI，检查版本、帮助及本地配置。",
        "在交互界面通过 /preferences 配置模型；不要把 API key 粘贴到本站。",
        "在授权项目目录发起只读任务，并核对返回内容。"
      ],
      "commands": [
        "npm install -g @craftline/mind",
        "mind --version",
        "mind doctor",
        "mind exec \"概述当前项目的目录结构\""
      ],
      "source": publicSource("site/mind/src/content/docs/getting-started.md")
    },
    {
      "id": "execution",
      "title": "运行入口与工具权限",
      "summary": "持续对话、单次执行、订阅与 MCP 服务。",
      "paragraphs": [
        "公开运行方式指南区分交互会话、mind exec、agent listen 与 stdio MCP 服务。远端订阅默认不自动执行消息。",
        "执行前核对权限、工具来源及数据边界；本页不连接模型、远程服务或工具。"
      ],
      "steps": [
        "根据任务类型选择入口。",
        "只授予完成任务所需的权限。",
        "核对工具输出和任务状态，避免把本地退出等同于远端任务完成。"
      ],
      "commands": [
        "mind --help",
        "mind",
        "mind exec \"检查项目并建议验证步骤\""
      ],
      "source": publicSource("site/mind/src/content/docs/capabilities.md")
    }
  ]
},
  aether: {
  "status": "concept-only",
  "architecture": [
    "设备发现",
    "连接与授权",
    "任务分配",
    "结果与释放"
  ],
  "guides": [
    {
      "id": "device-coordination",
      "title": "设备连接与并行任务",
      "summary": "通用设备资源分配、并行度与会话生命周期。",
      "paragraphs": [
        "设备测试需要明确设备所有权、授权范围和互斥占用，任务结束时释放资源。有限设备数决定并行执行的理论上限。",
        "尚无获准公开的 Aether 产品手册；实验只模拟调度批次，不代表产品已实现某个平台、设备容量或接口。"
      ],
      "steps": [
        "使用虚构的设备数和任务数。",
        "计算理想并行批次，考虑资源占用。",
        "在实际环境中另行验证连接、隔离和释放。"
      ]
    }
  ]
}
} as const satisfies Record<ProductSlug, ProductGuide>;

// 固定公开站点清单中的文档标识，保留旧站正文入口与历史书签。
export const mindReferences = [
  {
    "id": "overview",
    "title": "项目总览",
    "summary": "了解产品定位、安装方式、模型配置与工具来源，找到适合当前任务的入口。",
    "sourcePath": "Assets/Mind/README.md"
  },
  {
    "id": "system-architecture",
    "title": "系统架构",
    "summary": "Mind、AppServer 与 Fabric 的跨系统职责、Authority、生命周期和集成边界。",
    "sourcePath": "Assets/Mind/ARCHITECTURE_SYSTEM.md"
  },
  {
    "id": "client-architecture",
    "title": "客户端架构",
    "summary": "ProxyMind 客户端内部包边界、依赖方向、状态所有权和生命周期。",
    "sourcePath": "Assets/Mind/ARCHITECTURE.md"
  },
  {
    "id": "architecture-scorecard",
    "title": "架构评分卡",
    "summary": "阶段性架构评审、成熟度评分与后续验证重点，不定义架构事实。",
    "sourcePath": "Assets/Mind/ARCHITECTURE_SCORECARD.md"
  },
  {
    "id": "license",
    "title": "仓库授权",
    "summary": "本仓库附带的 GPL-3.0 许可原文；涉及授权条件时请阅读完整条款。",
    "sourcePath": "Assets/Mind/LICENSE.md"
  },
  {
    "id": "agents",
    "title": "编码代理约定",
    "summary": "面向参与修改本仓库的编码代理：按工作前检查、代码约束、验证和安全要求阅读。",
    "sourcePath": "Assets/Mind/AGENTS.md"
  },
  {
    "id": "docs-index",
    "title": "文档索引",
    "summary": "按任务领域浏览全部文档，快速定位操作指南、协议说明与维护约定。",
    "sourcePath": "Assets/Mind/docs/README.md"
  },
  {
    "id": "cli-usage",
    "title": "命令行使用参考",
    "summary": "查询终端命令、参数与组合示例，涵盖任务执行、会话恢复、模型配置和 MCP 管理。",
    "sourcePath": "Assets/Mind/docs/cli-usage.md"
  },
  {
    "id": "desktop-sidecar",
    "title": "原生桌面 Sidecar",
    "summary": "通过 computer 观察和操作本机窗口；区分日常启用、Windows/macOS 构建与原生桌面验收。",
    "sourcePath": "Assets/Mind/docs/desktop-sidecar.md"
  },
  {
    "id": "interactive-mode",
    "title": "交互模式",
    "summary": "掌握对话输入、工具审批、模型切换与会话恢复，了解每个快捷键和 slash 命令的作用。",
    "sourcePath": "Assets/Mind/docs/interactive-mode.md"
  },
  {
    "id": "context-usage-protocol",
    "title": "上下文用量客户端契约",
    "summary": "上下文用量事件、压缩与恢复，以及终端余量显示的权威数据口径。",
    "sourcePath": "Assets/Mind/docs/context-usage-protocol.md"
  },
  {
    "id": "session-deletion-protocol",
    "title": "会话删除客户端契约",
    "summary": "正式删除请求、完成回执、未知结果恢复与本地资源所有权边界。",
    "sourcePath": "Assets/Mind/docs/session-deletion-protocol.md"
  },
  {
    "id": "hooks",
    "title": "Hooks 配置",
    "summary": "在会话和任务的生命周期中接入自动化脚本，配置发现规则、信任与执行权限。",
    "sourcePath": "Assets/Mind/docs/hooks.md"
  },
  {
    "id": "mcp-server",
    "title": "MCP Server",
    "summary": "将代理能力接入支持 MCP 的应用，配置 stdio 服务并了解工具调用和关闭流程。",
    "sourcePath": "Assets/Mind/docs/mcp-server.md"
  },
  {
    "id": "playbook.api",
    "title": "接口实战",
    "summary": "从发送请求到提取数据、验证断言，组织可重复执行的接口任务。",
    "sourcePath": "Assets/Mind/docs/playbook.api.md"
  },
  {
    "id": "playbook.template",
    "title": "模板能力",
    "summary": "使用变量与表达式构建请求模板，准备签名材料并明确模板的处理边界。",
    "sourcePath": "Assets/Mind/docs/playbook.template.md"
  },
  {
    "id": "playbook.security",
    "title": "安全工具",
    "summary": "查阅摘要、JWT、RSA 与 AES 工具的用法，区分数据准备、签名和加解密步骤。",
    "sourcePath": "Assets/Mind/docs/playbook.security.md"
  },
  {
    "id": "playbook.load",
    "title": "云端压测与任务收束",
    "summary": "组织云端分布式压测，跟踪异步任务，并在结束时核对执行结果。",
    "sourcePath": "Assets/Mind/docs/playbook.load.md"
  },
  {
    "id": "playbook.device",
    "title": "设备域实战",
    "summary": "连接设备、选择操作能力，并将单设备动作扩展为可控的多设备任务。",
    "sourcePath": "Assets/Mind/docs/playbook.device.md"
  },
  {
    "id": "playbook.nativecoding",
    "title": "原生 coding 链路",
    "summary": "检查工作区、运行命令、应用补丁，再通过验证确认代码修改的结果。",
    "sourcePath": "Assets/Mind/docs/playbook.nativecoding.md"
  },
  {
    "id": "playbook.monkey",
    "title": "Monkey 扰动",
    "summary": "配置随机扰动任务，理解执行参数、停止条件与返回结果。",
    "sourcePath": "Assets/Mind/docs/playbook.monkey.md"
  },
  {
    "id": "agent-mode",
    "title": "订阅模式",
    "summary": "使用 agent listen 持续接收远端任务，管理连接、会话与中断后的恢复。",
    "sourcePath": "Assets/Mind/docs/agent-mode.md"
  },
  {
    "id": "playbook.media",
    "title": "多媒体链路",
    "summary": "准备本地媒体工具与输入文件，完成抽帧、转码和音轨处理；按需接入 Helix 录屏与试听。",
    "sourcePath": "Assets/Mind/docs/playbook.media.md"
  },
  {
    "id": "playbook.performance",
    "title": "性能实战",
    "summary": "结合画面证据、资源趋势与稳定性扰动，定位性能问题并验证优化结果。",
    "sourcePath": "Assets/Mind/docs/playbook.performance.md"
  },
  {
    "id": "architecture",
    "title": "产品背景与能力生态",
    "summary": "了解产品的使用场景、可选能力与生态组件；架构职责以正式架构文档为准。",
    "sourcePath": "Assets/Mind/docs/architecture.md"
  },
  {
    "id": "maintainer-guide",
    "title": "维护者指南",
    "summary": "维护文档事实源、站点导航与发布流程，确保源码和线上内容保持一致。",
    "sourcePath": "Assets/Mind/docs/maintainer-guide.md"
  },
  {
    "id": "mcp-oauth-acceptance",
    "title": "外接 MCP OAuth 验收",
    "summary": "源码或安装入口、系统凭据库和真实服务的重复验收步骤及脱敏记录模板。",
    "sourcePath": "Assets/Mind/docs/mcp-oauth-acceptance.md"
  }
].map(entry => ({
  ...entry, source: publicSource(entry.sourcePath),
  legacyUrl: 'https://www.appserverx.com/generated/' + entry.id + '/',
}));
