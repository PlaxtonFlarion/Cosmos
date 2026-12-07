import {fabricGateway} from './fabric-gateway.ts';
import {fabricGeometry} from './fabric-geometry.ts';
import {fabricCognition} from './fabric-cognition.ts';
import {fabricIntelligence} from './fabric-intelligence.ts';
import {fabricVision} from './fabric-vision.ts';
import {fabricIsolation} from './fabric-isolation.ts';
import {fabricCompute} from './fabric-compute.ts';

/** 共享证据结构不包含图形字段，七个领域保留各自严格类型。 */
export type FabricEvidence=Readonly<{
 id:string;
 choice:string;
 result:string;
 note:string;
 labels:readonly [string,string,string];
 values:readonly [string,string,string];
}>;

// 仅为构建期/验收提供全量索引；不引入内容层或浏览器运行时。
export const fabricExperimentDomains={
 gateway:fabricGateway,
 geometry:fabricGeometry,
 cognition:fabricCognition,
 intelligence:fabricIntelligence,
 vision:fabricVision,
 isolation:fabricIsolation,
 compute:fabricCompute,
} as const;
export const fabricExperiments={
 ...fabricGateway,
 ...fabricGeometry,
 ...fabricCognition,
 ...fabricIntelligence,
 ...fabricVision,
 ...fabricIsolation,
 ...fabricCompute,
} as const satisfies Readonly<Record<string,readonly FabricEvidence[]>>;

export function fabricCases(kind:string):readonly FabricEvidence[]|undefined{
 return Object.hasOwn(fabricExperiments,kind)?fabricExperiments[kind as keyof typeof fabricExperiments]:undefined;
}
