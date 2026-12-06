import type { ChronologyFocus, ChronologyFrame } from './knowledge-continuum.ts';

/** 空间节点只读地投影已有事实；观察选择不进入执行模型。 */
export type SpatialNodeId = ChronologyFocus | 'outbox' | 'broker';
export type SpatialNode = Readonly<{
  id: SpatialNodeId;
  label: string;
  evidence: string;
  historicalFocus: boolean;
}>;

export function spatialNodes(frame: ChronologyFrame, focus: readonly ChronologyFocus[]): readonly SpatialNode[] {
  const p = frame.projection;
  const node = (id: SpatialNodeId, label: string, evidence: string): SpatialNode => ({
    id, label, evidence, historicalFocus: focus.some(key => key === id),
  });
  if (p.kind === 'turn') return [
    node('observer', '观察端', p.connected ? '观察连接已建立' : '观察连接已断开'),
    node('turn', '持久执行核心', `执行门 ${p.gate} · ${p.phase}`),
  ];
  if (p.kind === 'outbox') return [
    node('outbox', '本地 Outbox', `消息 ${p.message} · ${p.confirmed ? '确认已落盘' : '尚未持久确认'}`),
    node('channel', '发布通道', `同一消息 ${p.message} · 代理累计接受 ${p.accepted} 次`),
    node('broker', '代理接受', `累计接受 ${p.accepted} 次`),
    node('receipt', '确认通道', p.confirmed ? '本地确认已落盘' : '本地确认仍缺失'),
  ];
  const s = p.state;
  const receipt = { none: '尚无回执', unknown: '结果未知', observed: '已取得可信回执', recorded: '回执已落盘' } as const;
  const ledger = { absent: '无账本', prepared: '账本准备', complete: '账本完成' } as const;
  return [
    node('ledger', '本地事务与账本', `${s.business ? '业务已提交' : '业务尚未提交'} · ${ledger[s.ledger]}`),
    node('channel', '投递通道', `累计投递 ${s.deliveries} 次`),
    node('effect', '外部效果', `实际效果 ${s.effects} 次 · 重试 ${s.retries} 次`),
    node('receipt', '可信回执', `${receipt[s.receipt]} · 核对 ${s.queries} 次`),
    node('boundary', '权威边界', `已忽略重复投递 ${s.ignored} 次`),
  ];
}

export type SpatialSnapshot = Readonly<{ frame: ChronologyFrame; focus: readonly ChronologyFocus[] }>;

/** 关联帧包含基线、历史焦域命中和证据变化；不是新增执行事件。 */
export function spatialEvidenceIndices(history: readonly SpatialSnapshot[], id: SpatialNodeId): readonly number[] {
  const kind = history[0]?.frame.projection.kind;
  if (history.some(snapshot => snapshot.frame.projection.kind !== kind)) return [];
  let previous: string | undefined;
  const indices: number[] = [];
  history.forEach(({ frame, focus }, i) => {
    const node = spatialNodes(frame, focus).find(item => item.id === id);
    if (!node) return;
    if (previous === undefined || node.evidence !== previous || node.historicalFocus) indices.push(i);
    previous = node.evidence;
  });
  return indices;
}

/** SVG viewBox 360×220 的观察锚点；只描述几何位置，不参与事实投影。 */
export function spatialAnchors(kind: ChronologyFrame['projection']['kind']): Readonly<Partial<Record<SpatialNodeId, readonly [number, number]>>> {
  if (kind === 'turn') return { observer: [75,100], turn: [267,100] };
  if (kind === 'outbox') return { outbox: [66,96], channel: [180,96], broker: [287,96], receipt: [180,157] };
  return { ledger: [66,100], boundary: [130,64], channel: [195,99], effect: [281,99], receipt: [180,163] };
}
