import {aetherConstellation,type AetherEvidence} from './aether-constellation.ts';
import {aetherConnection} from './aether-connection.ts';
import {aetherSignal} from './aether-signal.ts';
import {aetherControl} from './aether-control.ts';
import {aetherScheduling} from './aether-scheduling.ts';
import {aetherExecution} from './aether-execution.ts';
import {aetherEvidence} from './aether-evidence.ts';
import {aetherGovernance} from './aether-governance.ts';
export const aetherExperiments={...aetherConstellation,...aetherConnection,...aetherSignal,...aetherControl,...aetherScheduling,...aetherExecution,...aetherEvidence,...aetherGovernance} as const;
export function aetherCases(kind:string):readonly AetherEvidence[]|undefined{
 return Object.hasOwn(aetherExperiments,kind)?aetherExperiments[kind as keyof typeof aetherExperiments]:undefined;
}
