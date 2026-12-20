import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import logger from '../dist/scripts/logger.js';
import { canRun, runLostMap } from '../dist/scripts/logic/run-map.js';

const originalLoggerError = logger.error;
const originalLoggerWarn = logger.warn;
let env;

function makePage({ pages = [], divisions = 3, mapImage = 'map.webp', owner = true } = {}) {
    const parent = {
        pages: { contents: pages, values: () => pages.values() },
        canUserModify: (_user, action) => owner && action === 'update',
        created: [],
        failCreate: false,
        async createEmbeddedDocuments(type, data) {
            parent.created.push({ type, data });
            await Promise.resolve();
            if (parent.failCreate) throw new Error('create failed');
            return [{ id: 'result-1', ...data[0] }];
        },
    };
    return {
        id: 'page-1',
        name: 'Forest',
        text: { content: '<p>flavor</p>', format: 1 },
        system: { mapImage, divisions, rollTableAdjustments: '{}' },
        parent,
    };
}

beforeEach(() => {
    env = { notes: [], messages: [], shown: [], rolls: [], showThrows: false, msgRejects: false };
    logger.error = () => {};
    logger.warn = () => {};
    globalThis.CONST = { SORT_INTEGER_DENSITY: 100_000 };
    globalThis.game = {
        user: { id: 'u1' },
        i18n: {
            localize: (k) => k,
            format: (k, d) => `${k}|${JSON.stringify(d)}`,
        },
    };
    globalThis.ui = {
        notifications: {
            warn: (m) => {
                env.notes.push(['warn', m]);
            },
            error: (m) => {
                env.notes.push(['error', m]);
            },
        },
    };
    globalThis.ChatMessage = { getSpeaker: () => ({ alias: 'speaker' }) };
    globalThis.Roll = class {
        constructor(formula) {
            this.formula = formula;
            this.total = 42;
            this.dice = [{ results: [{ result: 3 }, { result: 12 }, { result: 20 }] }];
            env.rolls.push(this);
        }
        async evaluate() {
            await Promise.resolve();
            return this;
        }
        async toMessage(...args) {
            env.messages.push(args);
            await Promise.resolve();
            if (env.msgRejects) throw new Error('chat failed');
        }
    };
    globalThis.foundry = {
        utils: {
            escapeHTML: (v) =>
                v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
        },
        documents: {
            collections: {
                Journal: {
                    show: async (doc, opts) => {
                        env.shown.push([doc, opts]);
                        if (env.showThrows) throw new Error('not owner');
                    },
                },
            },
        },
    };
});

afterEach(() => {
    logger.error = originalLoggerError;
    logger.warn = originalLoggerWarn;
});

test('canRun is true when the user can update the parent journal and false otherwise', () => {
    assert.equal(canRun(makePage({ owner: true }), {}), true);
    assert.equal(canRun(makePage({ owner: false }), {}), false);
    assert.equal(canRun({ parent: null }, {}), false);
});

test('runLostMap refuses when canRun is false and creates nothing', async () => {
    const page = makePage({ owner: false });
    assert.equal(await runLostMap(page), null);
    assert.equal(page.parent.created.length, 0);
    assert.equal(env.rolls.length, 0);
    assert.equal(env.notes.length, 1);
    assert.equal(env.notes[0][0], 'warn');
    assert.match(env.notes[0][1], /notAllowed/);
});

test('not ready (no image, or divisions out of 1-6) -> warning, nothing created', async () => {
    for (const bad of [{ mapImage: '' }, { divisions: 0 }, { divisions: 7 }, { divisions: null }]) {
        env.notes = [];
        const page = makePage(bad);
        assert.equal(await runLostMap(page), null);
        assert.equal(page.parent.created.length, 0);
        assert.equal(env.notes.length, 1);
        assert.equal(env.notes[0][0], 'warn');
        assert.match(env.notes[0][1], /notReady\|\{"max":"6"\}/);
    }
});

test('happy path rolls "<divisions>d20", creates one page, posts toMessage with default options, shows the page', async () => {
    const page = makePage({ divisions: 3 });
    const result = await runLostMap(page);
    assert.equal(env.rolls[0].formula, '3d20');
    assert.equal(page.parent.created.length, 1);
    const [{ type, data }] = page.parent.created;
    assert.equal(type, 'JournalEntryPage');
    const [d] = data;
    assert.equal(d.type, 'foundry-getting-lost.lostMapResult');
    assert.match(d.name, /result\.pageName/);
    assert.match(d.name, /Forest/);
    assert.deepEqual(d.system, {
        name: d.name,
        mapImage: 'map.webp',
        divisions: 3,
        rollTableAdjustments: '{}',
        rollResult: [3, 12, 20],
    });
    assert.deepEqual(d.text, page.text);
    assert.equal(env.messages.length, 1);
    const [messageData, ...options] = env.messages[0];
    assert.deepEqual(messageData.speaker, { alias: 'speaker' });
    assert.equal(typeof messageData.flavor, 'string');
    assert.deepEqual(options, []);
    assert.equal(env.shown.length, 1);
    assert.equal(env.shown[0][0], result);
    assert.equal(result.id, 'result-1');
    assert.equal(env.notes.length, 0);
});

test('create fails -> error notification, no toMessage, no show, returns null', async () => {
    const page = makePage();
    page.parent.failCreate = true;
    assert.equal(await runLostMap(page), null);
    assert.equal(env.notes.length, 1);
    assert.equal(env.notes[0][0], 'error');
    assert.match(env.notes[0][1], /createFailed/);
    assert.equal(env.messages.length, 0);
    assert.equal(env.shown.length, 0);
});

test('toMessage rejects -> warning, page kept, still shown', async () => {
    env.msgRejects = true;
    const page = makePage();
    const result = await runLostMap(page);
    assert.equal(result.id, 'result-1');
    assert.equal(env.notes.length, 1);
    assert.equal(env.notes[0][0], 'warn');
    assert.match(env.notes[0][1], /chatFailed/);
    assert.equal(env.shown.length, 1);
});

test('Journal.show throws -> error notification, no throw', async () => {
    env.showThrows = true;
    const page = makePage();
    const result = await runLostMap(page);
    assert.equal(result.id, 'result-1');
    assert.equal(env.notes.length, 1);
    assert.equal(env.notes[0][0], 'error');
    assert.match(env.notes[0][1], /showFailed/);
});

test('two concurrent runs on the same page create exactly one page and one message', async () => {
    const page = makePage();
    const [a, b] = await Promise.all([runLostMap(page), runLostMap(page)]);
    assert.equal([a, b].filter((r) => r === null).length, 1);
    assert.equal(page.parent.created.length, 1);
    assert.equal(env.messages.length, 1);
    assert.equal(env.rolls.length, 1);
    // guard is released afterwards
    assert.notEqual(await runLostMap(page), null);
    assert.equal(page.parent.created.length, 2);
});

async function sortOf(pages) {
    const page = makePage({ pages });
    await runLostMap(page);
    return page.parent.created[0].data[0].sort;
}

test('sort = max existing sort + density; with no pages or missing sorts it is a finite number', async () => {
    assert.equal(await sortOf([{ sort: 100_000 }, { sort: 300_000 }, { sort: 200_000 }]), 400_000);
    assert.equal(await sortOf([]), 100_000);
    assert.equal(await sortOf([{}, { sort: undefined }]), 100_000);
    assert.equal(await sortOf([{ sort: NaN }, { sort: 5 }]), 100_005);
    assert.ok(Number.isFinite(await sortOf([{}])));
});

test('evaluate rejects -> resolves null with an error notification and no side effects', async () => {
    const page = makePage();
    globalThis.Roll.prototype.evaluate = () => Promise.reject(new Error('boom'));
    assert.equal(await runLostMap(page), null);
    assert.equal(env.notes.length, 1);
    assert.equal(env.notes[0][0], 'error');
    assert.match(env.notes[0][1], /createFailed/);
    assert.equal(page.parent.created.length, 0);
    assert.equal(env.messages.length, 0);
    assert.equal(env.shown.length, 0);
});

test('after an evaluate rejection a second run on the same page proceeds', async () => {
    const page = makePage();
    const original = globalThis.Roll.prototype.evaluate;
    globalThis.Roll.prototype.evaluate = () => Promise.reject(new Error('boom'));
    assert.equal(await runLostMap(page), null);
    globalThis.Roll.prototype.evaluate = original;
    assert.notEqual(await runLostMap(page), null);
    assert.equal(page.parent.created.length, 1);
});

test('chat flavor escapes the page name', async () => {
    const page = makePage();
    page.name = 'A<b>&';
    await runLostMap(page);
    const [{ flavor }] = env.messages[0];
    assert.ok(flavor.includes('A&lt;b&gt;&amp;'));
    assert.ok(!flavor.includes('<b>'));
});
