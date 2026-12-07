import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quadrantFor } from '../dist/scripts/logic/quadrant.js';

// Derived from LostMapResult._getCoordinatesFromRolls: isSouth = roll >= 10, isEast = roll > 5 && roll < 16.
const EXPECTED = {
    NW: [1, 2, 3, 4, 5],
    NE: [6, 7, 8, 9],
    SE: [10, 11, 12, 13, 14, 15],
    SW: [16, 17, 18, 19, 20],
};

for (const [quadrant, rolls] of Object.entries(EXPECTED)) {
    for (const roll of rolls) {
        test(`roll ${roll} is ${quadrant}`, () => {
            assert.equal(quadrantFor(roll), quadrant);
        });
    }
}

test('boundary 5|6 switches NW to NE', () => {
    assert.equal(quadrantFor(5), 'NW');
    assert.equal(quadrantFor(6), 'NE');
});

test('boundary 9|10 switches NE to SE', () => {
    assert.equal(quadrantFor(9), 'NE');
    assert.equal(quadrantFor(10), 'SE');
});

test('boundary 15|16 switches SE to SW', () => {
    assert.equal(quadrantFor(15), 'SE');
    assert.equal(quadrantFor(16), 'SW');
});

// Pins legacy behaviour for out-of-range input (not validated); change deliberately.
test('out-of-range input keeps legacy behaviour (0 is NW, 21 is SW)', () => {
    assert.equal(quadrantFor(0), 'NW');
    assert.equal(quadrantFor(21), 'SW');
});
