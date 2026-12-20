export interface DivisionLine {
    orientation: 'vertical' | 'horizontal';
    /**
     * Fraction of the map edge, between 0 and 1.
     */
    position: number;
    /**
     * Palette slot, 1-6.
     */
    colorIndex: number;
}

/**
 * Builds the grid lines for a map with the given number of divisions.
 * Division k (1-based) adds a vertical and a horizontal line at each odd multiple of 1/2^k.
 */
export function buildDivisionLines(divisions: number): DivisionLine[] {
    const lines: DivisionLine[] = [];

    for (let division = 1; division <= divisions; division++) {
        const slots = 2 ** division;

        for (let slot = 1; slot < slots; slot += 2) {
            const position = slot / slots;

            lines.push(
                { orientation: 'vertical', position, colorIndex: division },
                { orientation: 'horizontal', position, colorIndex: division },
            );
        }
    }

    return lines;
}
