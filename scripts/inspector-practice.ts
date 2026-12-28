// SPDX-License-Identifier: MPL-2.0
import {createHash} from 'node:crypto';
import {strToU8, zipSync} from 'fflate';

export const structuredData = {
    id: 'kubohiroyastructureddata',
    source: {type: 'remote-cacheable',
        url: 'https://cdn.jsdelivr.net/npm/@kubohiroya/turbowarp-structured-data@0.15.0/dist/structured-data.startup-flags.js'},
    execution: 'unsandboxed',
    sha256: '460ad6bc15083e7cd0ce6f9e971637e60abcbd7736acd11bb9491a2381e42443'
};

const signal = 'inspector-sample';
const message = '配列の変化を記録する';

// Run the visible Scratch stack only after the recording gate has succeeded.
// The lesson never writes frames or controls the inspector on the learner's behalf.
export function triggerSample(stage: any, index: number, t = (text: string) => text) {
    const name = t(message);
    const guard = 'guide' + index + 'Guard';
    stage.broadcasts[signal] = name;
    stage.blocks[guard].next = 'run-sample';
    stage.blocks['run-sample'] = {opcode: 'event_broadcastandwait', parent: guard, next: null,
        inputs: {BROADCAST_INPUT: [1, [11, name, signal]]}, fields: {}, shadow: false, topLevel: false};
}

export function inspectorSprite() {
    const svg = strToU8('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="72" viewBox="0 0 90 72">' +
        '<rect width="90" height="72" rx="14" fill="#172d50"/><path fill="#74e2cd" d="M12 12h18v48H12zm24 32h18v16H36zm24-16h18v32H60z"/></svg>');
    const assetId = createHash('md5').update(svg).digest('hex');
    const md5ext = assetId + '.svg';
    const text = (value: string) => [1, [10, value]];
    const name = text('numbers');
    const atRoot = {NAME: name, PATH: text('$')};
    const command = (opcode: string, parent: string, next: string | null, inputs: object) =>
        ({opcode: structuredData.id + '_' + opcode, parent, next, inputs, fields: {}, shadow: false, topLevel: false});
    const blocks = {
        sample: {opcode: 'event_whenbroadcastreceived', next: 'initial', parent: null, x: 40, y: 70, inputs: {},
            fields: {BROADCAST_OPTION: [message, signal]}, topLevel: true, shadow: false},
        initial: command('parseJson', 'sample', 'append', {NAME: name, TEXT: text('[3,1]')}),
        append: command('appendJson', 'initial', 'swap', {...atRoot, VALUE: text('2')}),
        swap: command('swapItems', 'append', null, {...atRoot, A: [1, [4, '0']], B: [1, [4, '2']]})
    };
    const sprite = {isStage: false, name: 'Lab', variables: {}, lists: {}, broadcasts: {}, blocks, comments: {},
        currentCostume: 0, costumes: [{name: 'Lab', assetId, md5ext, dataFormat: 'svg', bitmapResolution: 1,
            rotationCenterX: 45, rotationCenterY: 36}], sounds: [], volume: 100, layerOrder: 1, visible: false,
        x: 0, y: 0, size: 100, direction: 90, draggable: false, rotationStyle: 'all around'};
    return zipSync({'sprite.json': strToU8(JSON.stringify(sprite)), [md5ext]: svg}, {mtime: new Date(1980, 0, 1)});
}
