import {aetherConstellation,type AetherEvidence} from './aether-constellation.ts';
import {aetherConnection} from './aether-connection.ts';
export const aetherExperiments={...aetherConstellation,...aetherConnection} as const;
export function aetherCases(kind:string):readonly AetherEvidence[]|undefined{
 return Object.hasOwn(aetherExperiments,kind)?aetherExperiments[kind as keyof typeof aetherExperiments]:undefined;
}
