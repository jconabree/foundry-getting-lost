import { MODULE_ID, ROOT_CLASS, SETTING_SHOW_DIVISIONS } from '../constants.js';
import { guard } from '../guard.js';
import { locateRolls } from '../logic/quadrant.js';
import settings from '../settings.js';
import {
    type LostMapContext,
    TEMPLATE_ROOT,
    divisionLinesContext,
    toggleDivisionLines,
    withSystemClasses,
} from './shared.js';

const Base = foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet;
type Base = InstanceType<typeof Base>;

interface ResultContext extends LostMapContext {
    linesVisible?: boolean;
    rolls?: { value: number; quadrant: string; label: string }[];
    coordinates?: { top: number; left: number };
    percent?: number;
}

const EDIT_TEMPLATE = `${TEMPLATE_ROOT}/lost-map-result-edit.hbs`;
const VIEW_TEMPLATE = `${TEMPLATE_ROOT}/lost-map-result-view.hbs`;

function onToggleDivisions(this: LostMapResultSheet, _event: Event, target: HTMLElement) {
    return guard(() => {
        toggleDivisionLines(this.element, target);
    })();
}

/**
 * Read-only page sheet for the Lost Map Result subtype.
 */
export default class LostMapResultSheet extends Base<ResultContext> {
    static override DEFAULT_OPTIONS = {
        classes: [ROOT_CLASS, 'lost-map-result'],
        viewClasses: [ROOT_CLASS],
        position: { width: 700 },
        actions: {
            toggleDivisions: onToggleDivisions,
        },
    };

    // Result pages are not user-editable; edit mode shows the core title controls and a summary.
    static override EDIT_PARTS = {
        header: Base.EDIT_PARTS.header,
        content: { template: EDIT_TEMPLATE },
        footer: Base.EDIT_PARTS.footer,
    };

    static override VIEW_PARTS = {
        content: { template: VIEW_TEMPLATE, root: true },
    };

    protected override _initializeApplicationOptions(
        options: Parameters<Base['_initializeApplicationOptions']>[0],
    ) {
        return withSystemClasses(super._initializeApplicationOptions(options));
    }

    protected override async _prepareContentContext(
        context: ResultContext,
        options: Parameters<Base['_prepareContentContext']>[1],
    ): Promise<void> {
        await super._prepareContentContext(context, options);

        const page = this.page;

        if (!this.isView) {
            context.system = page.system as unknown as ResultContext['system'];

            return;
        }
        const system = page.system as unknown as {
            divisions: number;
            mapImage: string;
            rollResult: number[];
        };
        const location = locateRolls(system.rollResult);
        const content = page.text.content ?? '';

        context.system = system;
        context.text = {
            content,
            enriched: await foundry.applications.ux.TextEditor.implementation.enrichHTML(content, {
                // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- fvtt-types: `page` is a JournalEntryPage, not recognised as AnyDocument
                relativeTo: page,
                secrets: page.isOwner,
            }),
        };
        context.lines = divisionLinesContext(system.divisions);
        context.linesVisible = settings.getValue(SETTING_SHOW_DIVISIONS);
        context.rolls = system.rollResult.map((value, index) => {
            const quadrant = location.quadrants[index] ?? 'NW';

            return {
                value,
                quadrant,
                // eslint-disable-next-line unicorn/no-optional-chaining-on-undeclared-variable -- `game` is a Foundry global; `?.` guards i18n not being ready
                label: game.i18n?.localize(`${MODULE_ID}.quadrant.${quadrant}`) ?? quadrant,
            };
        });
        context.coordinates = { top: location.top, left: location.left };
        context.percent = location.size;
    }
}
