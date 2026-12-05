/** AppServer 的五阶段艺术叙事；稳定标识供后续进度映射使用。 */
export const gravityStages = [
  {
    "id": "chaos",
    "title": "混沌",
    "description": "散落的星尘尚未形成稳定轨道，变化没有共同的节律。"
  },
  {
    "id": "gravity",
    "title": "引力",
    "description": "微弱的相互作用逐渐汇聚物质，局部结构开始显现。"
  },
  {
    "id": "order",
    "title": "秩序",
    "description": "轨道形成可辨认的节律；秩序不是静止，而是变化中的规律。"
  },
  {
    "id": "disorder",
    "title": "失序",
    "description": "扰动改变原有轨迹，稳定结构也可能瓦解。"
  },
  {
    "id": "reconstruction",
    "title": "重建",
    "description": "物质重新分布，新的结构从旧有秩序的残余中形成。"
  }
] as const;
