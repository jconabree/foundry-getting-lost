import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link']);

/**
Counts top-level elements of a template after removing Handlebars comments and block tags.
*/
function topLevelElements(source) {
    const text = source
        .replaceAll(/\{\{!--[\s\S]*?--\}\}/g, '')
        .replaceAll(/\{\{![\s\S]*?\}\}/g, '')
        .replaceAll(/\{\{[#/^][^}]*\}\}/g, '')
        .replaceAll(/\{\{[^}]*\}\}/g, 'x');
    let depth = 0;
    let count = 0;
    let stray = '';
    let last = 0;
    for (const match of text.matchAll(/<(\/?)([a-z][\w-]*)(?![\w-])[^>]*?(\/?)>/gi)) {
        if (depth === 0) stray += text.slice(last, match.index);
        last = match.index + match[0].length;
        const [, closing, name, selfClosing] = match;
        if (closing) depth--;
        else {
            if (depth === 0) count++;
            if (!selfClosing && !VOID.has(name.toLowerCase())) depth++;
        }
    }
    stray += text.slice(last);
    assert.equal(stray.trim(), '', 'no top-level text outside the root element');
    return count;
}

// Every journal template is a PARTS template of one of the two sheets (edit or view).
const dir = new URL('../src/templates/journal/', import.meta.url);
const templates = readdirSync(dir).filter((name) => name.endsWith('.hbs'));

test('all four sheet templates are covered', () => {
    assert.equal(templates.length, 4);
});

for (const name of templates) {
    test(`${name} renders exactly one root element`, () => {
        const source = readFileSync(fileURLToPath(new URL(name, dir)), 'utf8');
        assert.equal(topLevelElements(source), 1);
    });
}
