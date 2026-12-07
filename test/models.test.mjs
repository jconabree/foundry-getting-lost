import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

class FakeField {
    constructor(...args) {
        this.args = args;
        this.options =
            args.find((a) => a && typeof a === 'object' && !(a instanceof FakeField)) ?? {};
    }
}
const names = ['StringField', 'FilePathField', 'NumberField', 'JSONField', 'ArrayField'];
let LostMap;
let LostMapResult;

before(async () => {
    const fields = Object.fromEntries(names.map((n) => [n, class extends FakeField {}]));
    globalThis.foundry = {
        abstract: { TypeDataModel: class {} },
        data: { fields },
    };
    ({ LostMap } = await import('../dist/scripts/models/LostMap.js'));
    ({ LostMapResult } = await import('../dist/scripts/models/LostMapResult.js'));
});

test('divisions is a NumberField with the documented options', () => {
    const { divisions } = LostMap.defineSchema();
    assert.ok(divisions instanceof globalThis.foundry.data.fields.NumberField);
    assert.deepEqual(divisions.options, {
        initial: 3,
        min: 1,
        max: 6,
        integer: true,
        nullable: false,
    });
    assert.ok(!('validate' in divisions.options));
    assert.ok(!('default' in divisions.options));
});

test('LostMap schema field names are unchanged', () => {
    assert.deepEqual(Object.keys(LostMap.defineSchema()), [
        'name',
        'mapImage',
        'divisions',
        'rollTableAdjustments',
    ]);
});

test('LostMapResult schema is LostMap plus rollResult', () => {
    assert.deepEqual(Object.keys(LostMapResult.defineSchema()), [
        'name',
        'mapImage',
        'divisions',
        'rollTableAdjustments',
        'rollResult',
    ]);
});

test('LostMap has no defaultRollAdjustments getter', () => {
    assert.equal('defaultRollAdjustments' in LostMap.prototype, false);
});

test('module.json documentTypes have no htmlFields and keep mapImage filePathFields', () => {
    const manifest = JSON.parse(readFileSync(new URL('../module.json', import.meta.url), 'utf8'));
    for (const type of ['lostMap', 'lostMapResult']) {
        const def = manifest.documentTypes.JournalEntryPage[type];
        assert.ok(!('htmlFields' in def), `${type} has htmlFields`);
        assert.deepEqual(def.filePathFields, { mapImage: ['IMAGE'] });
    }
});
