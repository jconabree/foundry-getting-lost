import { MODULE_ID } from '../constants.js';
import { buildDivisionLines } from '../logic/divisions.js';

export const TEMPLATE_ROOT = `modules/${MODULE_ID}/dist/templates/journal`;

export interface DivisionLineContext {
    orientation: 'vertical' | 'horizontal';
    percent: number;
    colorIndex: number;
}

/**
 * Division lines in the shape the templates use (percent instead of a 0-1 fraction).
 */
export function divisionLinesContext(divisions: number): DivisionLineContext[] {
    return buildDivisionLines(divisions).map(({ orientation, position, colorIndex }) => ({
        orientation,
        percent: position * 100,
        colorIndex,
    }));
}

/**
 * Adds `dnd5e2-journal` to the sheet and view classes only when running on dnd5e.
 * Core embeds page sheets frameless and reads `options.viewClasses` for the wrapper
 * (journal-entry-sheet.mjs:532), so the classes must be present in both lists.
 */
export function withSystemClasses<T extends { classes: string[]; viewClasses: string[] }>(
    options: T,
): T {
    // eslint-disable-next-line unicorn/no-optional-chaining-on-undeclared-variable -- `game` is a Foundry global; `?.` guards system not being ready
    if (game.system?.id === 'dnd5e') {
        options.classes = [...options.classes, 'dnd5e2-journal'];
        options.viewClasses = [...options.viewClasses, 'dnd5e2-journal'];
    }

    return options;
}

/**
 * Toggles the division lines inside a sheet and the state of the button that was clicked.
 */
export function toggleDivisionLines(root: HTMLElement, button: HTMLElement): void {
    button.classList.toggle('active');

    for (const line of root.querySelectorAll('.fgl-lost-map-division')) {
        line.classList.toggle('visible');
    }
}

/**
 * Core page-sheet render context.
 */
export type PageContext =
    foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet.RenderContext;

/**
 * Render context shared by both sheets: core context plus what the templates read.
 */
export interface LostMapContext extends PageContext {
    system?: { divisions: number; mapImage: string };
    text?: { content: string; enriched?: string };
    lines?: DivisionLineContext[];
}
