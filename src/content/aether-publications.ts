/** Aether 独立教程发布内容；合成模型与产品运行环境分离。 */
export const aetherConstellationPublications=[
 {id:'hybrid-topology',signature:'BINARY CONSTELLATION',question:'节点连接中心后，设备已经可以被控制了吗？',insight:'Aether 采用单活动中心与分布式节点。节点主动连接，中心先提交设备清单才建立该连接的命令就绪事实；设备还须满足控制条件。共享数据库不等于多中心高可用。',observation:'比较断线、已连接、清单提交和控制就绪四种独立快照，观察连接桥与设备的不同状态。',readout:'连接数、有效清单数与控制候选数分别计数；控制候选仍不等于租约已取得。',boundary:'固定一个中心、两个节点及四台合成设备；不模拟真实网络、设备在线率、授权或高可用。'},
 {id:'node-identity',signature:'PERSISTENT STAR',question:'重连、重新注册和中心变更会如何影响节点身份？',insight:'节点持久身份绑定中心。首次注册使用持久候选，只有完整且与候选一致的回执才能提交身份；保存的身份在同中心重启时复用。',observation:'比较同中心复用、中心变更、首次注册成功、回执不完整及回执不匹配，核对本地身份提交。',readout:'候选存在不等于已提交身份；拒绝复用不意味着历史中心记录已经删除。',boundary:'使用 N1、N2 等抽象标识，不显示凭据、不发起真实注册；成功场景假设本地写入成功。'},
 {id:'device-discovery',signature:'DISCOVERY HORIZON',question:'发现轮次结束，是否意味着全部驱动都已停止？',insight:'设备发现为有界并行轮次，每个驱动仅有一个在途调用。超时不会强制停止驱动；迟到结果不能跨轮发布。整轮超过清单上限时没有可发布清单。',observation:'比较全部完成、驱动超时、前轮仍在途和清单超过上限，观察可发布设备与在途驱动数。',readout:'可发布数量来自本轮有效结果；超时驱动的设备未知，不能计为零台真实设备。',boundary:'固定两个合成驱动；采用源码整轮 256 台上限，不测量发现耗时、不访问 USB 或设备。'},
] as const;
export const aetherConnectionPublications=[
 {id:'android',signature:'ANDROID ATTACHMENT',question:'ADB 已发现设备，是否已经具备远程 UI 控制能力？',insight:'Android Provider 仅将 ADB device 状态映射为 ready。节点另行检查 Appium 可用性、平台支持和会话隔离，才形成真实设备的 WebDriver 控制候选；最终仍须获得租约。',observation:'比较正常接入、未授权、离线、Appium 未就绪及会话回收未确认，核对设备就绪与控制候选。',readout:'发现、设备 ready 和控制候选是不同证据；候选不代表 UI 操作成功。',boundary:'合成状态不访问 ADB 或 Appium，不展示真实设备标识；省略账号权限和实际租约。'},
 {id:'ios',signature:'IOS ATTACHMENT',question:'WDA 短暂探测失败时，既有设备快照应如何解释？',insight:'iOS Provider 以 USB 附着、WDA 就绪和有效尺寸确定正常快照。仅同一附着的暂时失败可有限保留既有快照；明确未就绪不使用宽限。Appium 桥接和设备隔离独立于 WDA 观察。',observation:'比较有效尺寸、缺失尺寸、暂时失败、期限超限、新附着、明确未就绪与缺少桥接，观察快照边界。',readout:'待复查表示历史快照被暂保，不是新的实时健康证明；控制候选仍不等于授权。',boundary:'使用固定逻辑秒和合成条件，复现代表性源码分支；不运行 WDA 或连接真实手机。'},
 {id:'connection-lifecycle',signature:'GENERATION BRIDGE',question:'重连后的结果如何与原命令区分？',insight:'中心仅在存储接受有效清单后建立当前连接的命令就绪标志与 generation。结果按代次和等待命令身份关联，旧连接被替换后不能作为当前连接使用。',observation:'比较断线、等待清单、就绪、当前回执、旧代次回执及被替换连接，核对命令与回执的独立边界。',readout:'通道可用不是执行成功；回执匹配只说明可关联，仍需检查实际结果。',boundary:'固定合成连接与代次，不模拟并发竞态、重连时延、网络传输或真实设备执行。'},
] as const;
export const aetherSignalPublications=[
 {id:'encoding',signature:'REFERENCE SPECTRUM',question:'为什么 H.264 新连接不能从任意增量帧开始解码？',insight:'WebCodecs 播放器在初次配置后等待关键帧，增量帧不能代替它。队列超过限制时触发重新同步；提交解码与真正呈现属于不同事实。',observation:'比较首个增量帧、关键帧、同步后的增量帧及解码队列临界值，观察解码门禁。',readout:'允许提交仅表示本例门禁通过，不表示图像已解码、已呈现或操作已完成。',boundary:'复现已配置且未关闭的 WebCodecs 代表性分支；不生成真实视频或测量帧率。'},
 {id:'streaming',signature:'PARALLEL SIGNAL',question:'不同设备能力和浏览器支持如何决定视频通路？',insight:'浏览器优先选择支持的 WebRTC，再按能力选择 JPEG 或 H.264 播放方式。RTC 失败可切换到 WebCodecs 或 MSE 转发；其他错误的处理由独立恢复条件决定。',observation:'比较 RTC 能力、JPEG、浏览器解码能力和 RTC 失败时的目标模式，观察选择而非实际画面。',readout:'模式被选中并不证明连接建立、首帧呈现或真实设备可控。',boundary:'仅复现初始选择及 RTC 失败切换；不模拟所有错误、截图回退、ICE/TURN 或真实传输。'},
 {id:'congestion',signature:'SIGNAL PRESSURE',question:'为何视频积压时不能随意删除旧帧或立即切换画质？',insight:'中心订阅同时受 16 包等待槽及 16 MiB 计费上限约束；独立 JPEG 可替换待消费帧，H.264 与日志保持顺序。Android 带宽自适应分别要求降档与升档的持续时间和冷却期。',observation:'比较包数、字节边界、JPEG 替换及升降档时间条件，核对队列准入和目标档位。',readout:'计费字节与包槽数是独立上限，目标档位不是实测码率、帧率或端到端延迟。',boundary:'固定合成队列快照与连续候选假设，不模拟真实带宽、线程、消费速率或系统时钟。'},
] as const;
export const aetherControlPublications=[
 {id:'remote-control',signature:'AUTHORITY CROSSING',question:'等待设备执行门时，已经验证的控制权是否仍然有效？',insight:'中心与节点对设备动作串行准入，取得执行门后重新核对租约及上下文。续租与撤销有独立并发额度；通过动作门禁并不意味着设备已执行。',observation:'比较合法派发、初次拒绝、执行门占用、等待期间失效、取消和不支持动作，观察派发边界。',readout:'初次通过不代替再次校验；允许派发不代表动作完成或结果确认。',boundary:'只模拟代表性门禁组合，不执行真实动作、不模拟完整网络、调度或权限链路。'},
 {id:'ui-automation',signature:'SESSION INTEGRITY',question:'为什么只读查询失败与未知写操作不能使用相同的恢复策略？',insight:'真实设备 UI 控制共用 Appium。已建立的 WebDriver 会话在锁内处理请求；只读查找的调用错误不设置失败锁，而其他调用错误会留下未知结果并锁定会话。',observation:'比较正常响应、只读错误、写操作错误、已有失败锁、缺少会话及已关闭条件，核对请求入口。',readout:'协议响应不等于业务成功；写操作未知不证明没有产生效果，不能盲目重试。',boundary:'代表性 WebDriver 已校验请求模型，不构造真实指令、设备凭据或会话，不模拟建会话和清理细节。'},
 {id:'device-lease',signature:'TEMPORAL SOVEREIGNTY',question:'新的独占授权与迟到的续租如何保护当前控制权？',insight:'中心预留租约后请求节点授权，节点验证新 epoch、期限、设备状态与旧会话清理，再由中心激活记录。节点续租要求同身份与代次，现有和请求期限有效，并采用较大期限。',observation:'比较新旧授权、清理和隔离、中心激活与续租边界，核对节点确认和中心权威的区别。',readout:'未激活不能视为可执行租约，续租拒绝不改写本例期限；期限单调不保证外部动作已停止。',boundary:'使用固定逻辑秒和抽象授权条件；不模拟事务、真实时钟误差、撤销传播或设备控制。'},
] as const;
export const aetherPublications=[...aetherConstellationPublications,...aetherConnectionPublications,...aetherSignalPublications,...aetherControlPublications] as const;
