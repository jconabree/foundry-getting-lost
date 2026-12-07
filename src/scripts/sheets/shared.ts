import { MODULE_ID } from '../constants.js';
import { buildDivisionLines } from '../logic/divisions.js';

export const TEMPLATE_ROOT = `modules/${MODULE_ID}/dist/templates/journal`;

export type DivisionLineContext = {
    orientation: 'vertical' | 'horizontal';
    percent: number;
    colorIndex: number;
};

/** Division lines in the shape the templates use (percent instead of a 0-1 fraction). */
export function divisionLinesContext(divisions: number): DivisionLineContext[] {
    return buildDivisionLines(divisions).map(({ orientation, position, colorIndex }) => ({
        orientation,
        percent: position * 100,
        colorIndex,
    }));
}

/** Adds `dnd5e2-journal` to the sheet classes only when running on dnd5e. */
export function withSystemClasses<T extends { classes: string[] }>(options: T): T {
    if (game.system?.id === 'dnd5e') {
        options.classes = [...options.classes, 'dnd5e2-journal'];
    }

    return options;
}

/** Toggles the division lines inside a sheet and the state of the button that was clicked. */
export function toggleDivisionLines(root: HTMLElement, button: HTMLElement): void {
    button.classList.toggle('active');

    for (const line of root.querySelectorAll('.fgl-lost-map-division')) {
        line.classList.toggle('visible');
    }
}

type JournalSheet = typeof foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet;

/** Core page-sheet render context. */
export type PageContext =
    foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet.RenderContext;

/** Render context shared by both sheets: core context plus what the templates read. */
export interface LostMapContext extends PageContext {
    system?: { divisions: number; mapImage: string };
    text?: { content: string; enriched?: string };
    lines?: DivisionLineContext[];
}

export type { JournalSheet };
