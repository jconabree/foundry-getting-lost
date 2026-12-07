import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDivisionLines } from '../dist/scripts/logic/divisions.js';

// Expected values are derived from the pre-upgrade _addDivisionLines
// (src/scripts/sheets/LostMap.ts and LostMapResult.ts). For division index k (0-based):
//   numberOfLines = 2^(k+1), basePercent = 100 / numberOfLines, only odd i in 1..numberOfLines
//   are kept, percent = basePercent * i, colour = lineColors[k].
// The templates render each entry as one vertical and one horizontal line at that percent,
// so every position yields a vertical then a horizontal line. position = percent / 100.
// Rule for n = 6 (not reachable in the old sheets): same formula, k = 5 -> odd i / 64, colour 6.
const POSITIONS_BY_DIVISION = [
    [0.5],
    [0.25, 0.75],
    [0.125, 0.375, 0.625, 0.875],
    [0.0625, 0.1875, 0.3125, 0.4375, 0.5625, 0.6875, 0.8125, 0.9375],
    [
        0.03125, 0.09375, 0.15625, 0.21875, 0.28125, 0.34375, 0.40625, 0.46875, 0.53125, 0.59375,
        0.65625, 0.71875, 0.78125, 0.84375, 0.90625, 0.96875,
    ],
    Array.from({ length: 32 }, (_, j) => (2 * j + 1) / 64),
];

function expectedFor(divisions) {
    return POSITIONS_BY_DIVISION.slice(0, divisions).flatMap((positions, k) =>
        positions.flatMap((position) => [
            { orientation: 'vertical', position, colorIndex: k + 1 },
            { orientation: 'horizontal', position, colorIndex: k + 1 },
        ]),
    );
}

for (let n = 1; n <= 6; n++) {
    test(`n = ${n} reproduces the legacy line set`, () => {
        assert.deepEqual(buildDivisionLines(n), expectedFor(n));
    });
}

test('n = 1 is a single centred cross', () => {
    assert.deepEqual(buildDivisionLines(1), [
        { orientation: 'vertical', position: 0.5, colorIndex: 1 },
        { orientation: 'horizontal', position: 0.5, colorIndex: 1 },
    ]);
});

test('colorIndex stays within 1-6 and n = 6 uses index 6', () => {
    const lines = buildDivisionLines(6);
    assert.ok(lines.every((line) => line.colorIndex >= 1 && line.colorIndex <= 6));
    assert.ok(lines.some((line) => line.colorIndex === 6));
    assert.equal(lines.length, 2 * (2 ** 6 - 1));
});

test('positions are strictly inside 0-1', () => {
    for (const line of buildDivisionLines(6)) {
        assert.ok(line.position > 0 && line.position < 1);
    }
});
