import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import logger from '../dist/scripts/logger.js';

logger.error = () => {};
logger.warn = () => {};

const enrichCalls = [];
const settingValues = { 'results-show-divisions': true };
let notes = [];

// FakeBase mirrors Foundry's sheet base class, so it keeps Foundry's member names and order.
/* eslint-disable unicorn/prefer-private-class-fields, unicorn/consistent-class-member-order -- member names/order must match Foundry's API */
class FakeBase {
    static DEFAULT_OPTIONS = { classes: ['journal-sheet'] };
    static EDIT_PARTS = {
        header: { template: 'core-header' },
        footer: { template: 'core-footer' },
    };
    static VIEW_PARTS = {};
    constructor(page, options = {}) {
        this.document = page;
        this.options = this._initializeApplicationOptions(options);
    }
    get isView() {
        return this.options.mode === 'view';
    }
    get page() {
        return this.document;
    }
    _initializeApplicationOptions(options) {
        return {
            ...options,
            classes: [...(options.classes ?? [])],
            viewClasses: [...(options.viewClasses ?? [])],
            window: { frame: true, ...options.window },
        };
    }
    get rendered() {
        return true;
    }
    editor = undefined; // set by tests
    form = { querySelector: () => this.editor };
    _canRender() {
        return true;
    }
    async _prepareContentContext() {}
}
/* eslint-enable unicorn/prefer-private-class-fields, unicorn/consistent-class-member-order -- end of Foundry mirror */

globalThis.foundry = {
    applications: {
        sheets: { journal: { JournalEntryPageHandlebarsSheet: FakeBase } },
        ux: {
            TextEditor: {
                implementation: {
                    enrichHTML: async (content, options) => {
                        enrichCalls.push({ content, options });
                        return `ENRICHED(${content})`;
                    },
                },
            },
        },
    },
};
globalThis.game = {
    system: { id: 'dnd5e' },
    user: { id: 'u1' },
    i18n: { localize: (k) => k, format: (k) => k },
    settings: { get: (_scope, key) => settingValues[key] },
};
globalThis.ui = {
    notifications: {
        warn: (m) => {
            notes.push(m);
        },
        error: (m) => {
            notes.push(m);
        },
    },
};
globalThis.CONST = { SORT_INTEGER_DENSITY: 100_000 };

const { default: LostMapSheet } = await import('../dist/scripts/sheets/LostMapSheet.js');
const { default: LostMapResultSheet } =
    await import('../dist/scripts/sheets/LostMapResultSheet.js');
const { ROOT_CLASS } = await import('../dist/scripts/constants.js');

function makePage({ owner = true, canUpdate = true } = {}) {
    const rollResult = [3, 12, 20];

    return {
        id: 'p1',
        name: 'Forest',
        isOwner: owner,
        text: { content: '<p>flavor</p>', format: 1 },
        system: { mapImage: 'map.webp', divisions: 3, rollResult, rollTableAdjustments: '{}' },
        parent: {
            canUserModify: (_u, action) => canUpdate && action === 'update',
            pages: { contents: [] },
        },
    };
}

beforeEach(() => {
    enrichCalls.length = 0;
    notes = [];
    settingValues['results-show-divisions'] = true;
    globalThis.game.system.id = 'dnd5e';
});

test('map sheet: root class, actions and parts', () => {
    assert.ok(LostMapSheet.DEFAULT_OPTIONS.classes.includes(ROOT_CLASS));
    assert.equal(typeof LostMapSheet.DEFAULT_OPTIONS.actions.runMap, 'function');
    assert.equal(typeof LostMapSheet.DEFAULT_OPTIONS.actions.toggleDivisions, 'function');
    assert.ok(
        LostMapSheet.VIEW_PARTS.content.template.endsWith('/templates/journal/lost-map-view.hbs'),
    );
    assert.ok(
        LostMapSheet.EDIT_PARTS.content.template.endsWith('/templates/journal/lost-map-edit.hbs'),
    );
    assert.deepEqual(LostMapSheet.EDIT_PARTS.header, FakeBase.EDIT_PARTS.header);
    assert.ok(LostMapResultSheet.DEFAULT_OPTIONS.classes.includes(ROOT_CLASS));
    assert.equal(typeof LostMapResultSheet.DEFAULT_OPTIONS.actions.toggleDivisions, 'function');
    assert.ok(LostMapResultSheet.VIEW_PARTS.content.template.endsWith('/lost-map-result-view.hbs'));
});

test('viewClasses carry the root class and dnd5e2-journal only on dnd5e (core reads options.viewClasses)', () => {
    for (const Sheet of [LostMapSheet, LostMapResultSheet]) {
        assert.ok(Sheet.DEFAULT_OPTIONS.viewClasses.includes(ROOT_CLASS));
        const options = new Sheet(makePage(), {
            viewClasses: [ROOT_CLASS],
            window: { frame: false },
        }).options;
        assert.ok(options.viewClasses.includes(ROOT_CLASS));
        assert.ok(options.viewClasses.includes('dnd5e2-journal'));
        globalThis.game.system.id = 'pf2e';
        const other = new Sheet(makePage(), { viewClasses: [ROOT_CLASS] }).options;
        assert.ok(other.viewClasses.includes(ROOT_CLASS));
        assert.ok(!other.viewClasses.includes('dnd5e2-journal'));
        globalThis.game.system.id = 'dnd5e';
    }
});

test('a dirty prose-mirror blocks re-render; clean or frameless does not', () => {
    const sheet = new LostMapSheet(makePage(), { mode: 'edit' });
    sheet.editor = { isDirty: () => true };
    assert.equal(sheet._canRender({}), false);
    assert.equal(sheet._canRender({ resync: true }), true);
    assert.equal(sheet._canRender({ window: { detached: true } }), true);
    sheet.editor = { isDirty: () => false };
    assert.equal(sheet._canRender({}), true);
    const framed = new LostMapSheet(makePage(), { mode: 'view', window: { frame: false } });
    framed.editor = { isDirty: () => true };
    assert.equal(framed._canRender({}), true);
});

test('result edit mode uses an edit template and skips view-only context', async () => {
    assert.ok(LostMapResultSheet.EDIT_PARTS.content.template.endsWith('/lost-map-result-edit.hbs'));
    assert.equal(LostMapResultSheet.EDIT_PARTS.content.root, undefined);
    const context = {};
    await new LostMapResultSheet(makePage(), { mode: 'edit' })._prepareContentContext(context, {});
    assert.equal(context.rolls, undefined);
    assert.equal(enrichCalls.length, 0);
});

test('map view context: canRun follows permission, lines and enriched text', async () => {
    const owner = new LostMapSheet(makePage(), { mode: 'view' });
    const context = {};
    await owner._prepareContentContext(context, {});
    assert.equal(context.canRun, true);
    assert.equal(context.lines.length, 14);
    assert.deepEqual(context.lines[0], { orientation: 'vertical', percent: 50, colorIndex: 1 });
    assert.equal(context.text.enriched, 'ENRICHED(<p>flavor</p>)');

    const observer = new LostMapSheet(makePage({ canUpdate: false }), { mode: 'view' });
    const observerContext = {};
    await observer._prepareContentContext(observerContext, {});
    assert.equal(observerContext.canRun, false);
});

test('enrichHTML secrets follow ownership (review focus 5)', async () => {
    const observer = new LostMapSheet(makePage({ owner: false }), { mode: 'view' });
    await observer._prepareContentContext({}, {});
    assert.equal(enrichCalls[0].options.secrets, false);
    assert.equal(enrichCalls[0].options.relativeTo, observer.page);

    const owner = new LostMapSheet(makePage({ owner: true }), { mode: 'view' });
    await owner._prepareContentContext({}, {});
    assert.equal(enrichCalls[1].options.secrets, true);

    const result = new LostMapResultSheet(makePage({ owner: false }), { mode: 'view' });
    await result._prepareContentContext({}, {});
    assert.equal(enrichCalls[2].options.secrets, false);
});

test('map edit context exposes system data and division choices, no enrichment', async () => {
    const sheet = new LostMapSheet(makePage(), { mode: 'edit' });
    const context = {};
    await sheet._prepareContentContext(context, {});
    assert.equal(context.system.divisions, 3);
    assert.equal(Object.keys(context.divisionChoices).length, 6);
    assert.equal(context.divisionChoices['6'], 'foundry-getting-lost.sheet.divisionOption6');
    assert.equal(context.text.content, '<p>flavor</p>');
    assert.equal(enrichCalls.length, 0);
});

test('result context: quadrants, marker, lines, setting default', async () => {
    const sheet = new LostMapResultSheet(makePage(), { mode: 'view' });
    const context = {};
    await sheet._prepareContentContext(context, {});
    assert.deepEqual(
        context.rolls.map((r) => [r.value, r.quadrant]),
        [
            [3, 'NW'],
            [12, 'SE'],
            [20, 'SW'],
        ],
    );
    assert.equal(context.rolls[0].label, 'foundry-getting-lost.quadrant.NW');
    assert.equal(context.coordinates.top, 37.5);
    assert.equal(context.coordinates.left, 25);
    assert.equal(context.percent, 12.5);
    assert.equal(context.lines.length, 14);
    assert.equal(context.linesVisible, true);

    settingValues['results-show-divisions'] = false;
    const hidden = {};
    await new LostMapResultSheet(makePage(), { mode: 'view' })._prepareContentContext(hidden, {});
    assert.equal(hidden.linesVisible, false);
});

test('dnd5e2-journal class only on dnd5e', () => {
    assert.ok(new LostMapSheet(makePage()).options.classes.includes('dnd5e2-journal'));
    assert.ok(new LostMapResultSheet(makePage()).options.classes.includes('dnd5e2-journal'));
    globalThis.game.system.id = 'pf2e';
    assert.ok(!new LostMapSheet(makePage()).options.classes.includes('dnd5e2-journal'));
    assert.ok(!new LostMapResultSheet(makePage()).options.classes.includes('dnd5e2-journal'));
});

test('runMap action disables the button while running and re-enables it', async () => {
    const page = makePage({ canUpdate: false }); // run reports "not allowed" without creating anything
    const sheet = new LostMapSheet(page, { mode: 'view' });
    const target = { disabled: false };
    let disabledDuringRun;
    globalThis.ui.notifications.warn = (m) => {
        disabledDuringRun = target.disabled;
        notes.push(m);
    };
    await LostMapSheet.DEFAULT_OPTIONS.actions.runMap.call(sheet, {}, target);
    assert.equal(disabledDuringRun, true);
    assert.equal(target.disabled, false);
    assert.deepEqual(notes, ['foundry-getting-lost.notifications.notAllowed']);
});

function mk() {
    const set = new Set();
    return {
        classList: {
            toggle: (c) => (set.has(c) ? set.delete(c) : set.add(c)),
            has: (c) => set.has(c),
        },
    };
}

test('toggleDivisions flips the active/visible classes within the sheet only', async () => {
    const lines = [mk(), mk()];
    const sheet = new LostMapResultSheet(makePage(), { mode: 'view' });
    Object.defineProperty(sheet, 'element', {
        value: { querySelectorAll: (sel) => (sel === '.fgl-lost-map-division' ? lines : []) },
    });
    const target = mk();
    await LostMapResultSheet.DEFAULT_OPTIONS.actions.toggleDivisions.call(sheet, {}, target);
    assert.ok(target.classList.has('active'));
    assert.ok(lines.every((l) => l.classList.has('visible')));
    await LostMapResultSheet.DEFAULT_OPTIONS.actions.toggleDivisions.call(sheet, {}, target);
    assert.ok(!target.classList.has('active'));
    assert.ok(lines.every((l) => !l.classList.has('visible')));
});

test('_onAutosave re-renders the parent journal', () => {
    const page = makePage();
    const calls = [];
    page.parent.render = (force) => {
        calls.push(force);
    };
    new LostMapSheet(page, { mode: 'edit' })._onAutosave('<p>x</p>');
    assert.deepEqual(calls, [false]);
});
