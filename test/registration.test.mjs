import { test } from 'node:test';
import assert from 'node:assert/strict';

// Static-only shape mirrors Foundry's sheet base class, which the module extends.
// eslint-disable-next-line unicorn/no-static-only-class -- stand-in for a Foundry base class
class FakeBase {
    static DEFAULT_OPTIONS = {};
    static EDIT_PARTS = {};
    static VIEW_PARTS = {};
}
const registered = [];
class FakeJournalEntryPage {}

globalThis.foundry = {
    abstract: { TypeDataModel: class {} },
    applications: {
        sheets: { journal: { JournalEntryPageHandlebarsSheet: FakeBase } },
        apps: {
            DocumentSheetConfig: {
                registerSheet: (...args) => {
                    registered.push(args);
                },
            },
        },
        ux: { TextEditor: { implementation: { enrichHTML: async (c) => c } } },
    },
    documents: { JournalEntryPage: FakeJournalEntryPage },
};
globalThis.CONFIG = { JournalEntryPage: { dataModels: {} } };
globalThis.game = { system: { id: 'dnd5e' }, settings: { get: () => true } };

const { registerModule } = await import('../dist/scripts/registration.js');
const { default: LostMapSheet } = await import('../dist/scripts/sheets/LostMapSheet.js');
const { default: LostMapResultSheet } =
    await import('../dist/scripts/sheets/LostMapResultSheet.js');

test('registerModule registers models and both sheets as default, unconfigurable', () => {
    registerModule();

    assert.ok(globalThis.CONFIG.JournalEntryPage.dataModels['foundry-getting-lost.lostMap']);
    assert.ok(globalThis.CONFIG.JournalEntryPage.dataModels['foundry-getting-lost.lostMapResult']);
    assert.equal(registered.length, 2);

    const [[doc1, scope1, sheet1, opts1], [doc2, scope2, sheet2, opts2]] = registered;
    assert.equal(doc1, FakeJournalEntryPage);
    assert.equal(doc2, FakeJournalEntryPage);
    assert.equal(scope1, 'foundry-getting-lost');
    assert.equal(scope2, 'foundry-getting-lost');
    assert.equal(sheet1, LostMapSheet);
    assert.equal(sheet2, LostMapResultSheet);
    assert.deepEqual(opts1, {
        types: ['foundry-getting-lost.lostMap'],
        makeDefault: true,
        canConfigure: false,
        label: 'foundry-getting-lost.sheet.lostMap',
    });
    assert.deepEqual(opts2, {
        types: ['foundry-getting-lost.lostMapResult'],
        makeDefault: true,
        canConfigure: false,
        label: 'foundry-getting-lost.sheet.lostMapResult',
    });
});
