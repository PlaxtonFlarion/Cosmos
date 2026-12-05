/** 离线教学实验只使用合成参数，不调用真实产品、网络或设备。 */
export type LabId = 'appserver' | 'memrix' | 'framix' | 'fabric' | 'mind' | 'aether';
const labRanges = {
  appserver:{min:1,max:10,initial:3},
  memrix:{min:0,max:20,initial:5},
  framix:{min:15,max:120,initial:30},
  fabric:{min:0,max:180,initial:60},
  mind:{min:0,max:6,initial:2},
  aether:{min:1,max:6,initial:2},
} as const;
/** 说明文案只供服务端模板使用；运行时只引用数值边界。 */
export const labs = {
  appserver: { title: '幂等执行实验', input: '重复提交次数', ...labRanges.appserver, unit: '次', explanation: '假设所有请求拥有相同身份且首次成功，去重后只产生一次效果。' },
  memrix: { title: '采样趋势实验', input: '每次采样增长量', ...labRanges.memrix, unit: 'MiB', explanation: '合成序列从 100 MiB 开始，连续五次等量增长；不据此判定内存泄漏。' },
  framix: { title: '恒定帧率耗时实验', input: '帧率', ...labRanges.framix, unit: 'fps', explanation: '假设两个事件相隔 60 帧且帧率恒定，估算事件间时间。' },
  fabric: { title: '向量方向相似度实验', input: '两向量夹角', ...labRanges.fabric, unit: '°', explanation: '单位向量余弦相似度等于夹角余弦；相似度不是正确性或事实判断。' },
  mind: { title: '最小权限实验', input: '已授权操作数', ...labRanges.mind, unit: '项', explanation: '六项虚构操作中仅已授权项可进入执行候选，其他必须阻止。' },
  aether: { title: '设备并行批次实验', input: '可用设备数', ...labRanges.aether, unit: '台', explanation: '假设 12 个等时长任务、每台设备每批执行一个且无故障，计算理想批次。' },
} as const satisfies Record<LabId, { title: string; input: string; min: number; max: number; initial: number; unit: string; explanation: string }>;

export function evaluateLab(id: LabId, raw: number): string {
  const lab = labRanges[id];
  const value = Math.round(Math.max(lab.min, Math.min(lab.max, Number.isFinite(raw) ? raw : lab.initial)));
  switch (id) {
    case 'appserver': return '执行效果 1 次；去重 ' + (value - 1) + ' 次';
    case 'memrix': return '最终 ' + (100 + value * 5) + ' MiB；总增长 ' + value * 5 + ' MiB';
    case 'framix': return (60 / value * 1000).toFixed(1) + ' ms';
    case 'fabric': return Math.cos(value * Math.PI / 180).toFixed(3);
    case 'mind': return '允许 ' + value + ' 项；阻止 ' + (6 - value) + ' 项';
    case 'aether': return Math.ceil(12 / value) + ' 批';
  }
}
