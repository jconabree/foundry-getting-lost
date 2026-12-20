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

export interface RollLocation {
    /**
     * Quadrant picked by each roll, in order.
     */
    quadrants: Quadrant[];
    /**
     * Marker offset from the top edge, in percent of the map height.
     */
    top: number;
    /**
     * Marker offset from the left edge, in percent of the map width.
     */
    left: number;
    /**
     * Marker edge length, in percent of the map.
     */
    size: number;
}

/**
 * Narrows the landing spot roll by roll: each roll halves the square and moves into its quadrant.
 * @param rolls The d20 results, in roll order.
 * @returns The quadrant of every roll and the final square.
 */
export function locateRolls(rolls: number[]): RollLocation {
    let top = 0;
    let left = 0;
    const quadrants = rolls.map((roll, index) => {
        const quadrant = quadrantFor(roll);
        const step = 100 / 2 ** (index + 1);

        if (quadrant.startsWith('S')) top += step;
        if (quadrant.endsWith('E')) left += step;

        return quadrant;
    });

    return { quadrants, top, left, size: 100 / 2 ** rolls.length };
}
