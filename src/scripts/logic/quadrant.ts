export type Quadrant = 'NW' | 'NE' | 'SE' | 'SW';

/**
 * Maps a d20 roll to the quadrant it selects: 1-5 NW, 6-9 NE, 10-15 SE, 16-20 SW.
 * Input is a d20 result (integer 1-20); out-of-range input is not validated.
 */
export function quadrantFor(roll: number): Quadrant {
    const isSouth = roll >= 10;
    const isEast = roll > 5 && roll < 16;

    if (isSouth) {
        return isEast ? 'SE' : 'SW';
    }

    return isEast ? 'NE' : 'NW';
}
