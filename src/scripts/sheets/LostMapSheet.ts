import { MAX_DIVISIONS, MODULE_ID, ROOT_CLASS } from '../constants.js';
import { guard } from '../guard.js';
import { canRun, runLostMap } from '../logic/run-map.js';
import {
    type LostMapContext,
    TEMPLATE_ROOT,
    divisionLinesContext,
    toggleDivisionLines,
    withSystemClasses,
} from './shared.js';

const Base = foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet;
type Base = InstanceType<typeof Base>;

interface MapViewContext extends LostMapContext {
    canRun?: boolean;
    divisionChoices?: Record<string, string>;
}

/**
 * Runs the map; the button stays disabled while the run is in progress.
 */
function onRunMap(this: LostMapSheet, _event: Event, target: HTMLElement) {
    return guard(async () => {
        const button = target as HTMLButtonElement;

        button.disabled = true;

        try {
            await runLostMap(this.page);
        } finally {
            button.disabled = false;
        }
    })();
}

function onToggleDivisions(this: LostMapSheet, _event: Event, target: HTMLElement) {
    return guard(() => {
        toggleDivisionLines(this.element, target);
    })();
}

/**
 * Page sheet for the Lost Map subtype: edits the map and runs it from the view.
 */
export default class LostMapSheet extends Base<MapViewContext> {
    static override DEFAULT_OPTIONS = {
        classes: [ROOT_CLASS, 'lost-map'],
        viewClasses: [ROOT_CLASS],
        position: { width: 700 },
        actions: {
            runMap: onRunMap,
            toggleDivisions: onToggleDivisions,
        },
    };

    static override EDIT_PARTS = {
        header: Base.EDIT_PARTS.header,
        content: {
            template: `${TEMPLATE_ROOT}/lost-map-edit.hbs`,
            classes: ['standard-form'],
        },
        footer: Base.EDIT_PARTS.footer,
    };

    static override VIEW_PARTS = {
        content: { template: `${TEMPLATE_ROOT}/lost-map-view.hbs`, root: true },
    };

    protected override _initializeApplicationOptions(
        options: Parameters<Base['_initializeApplicationOptions']>[0],
    ) {
        return withSystemClasses(super._initializeApplicationOptions(options));
    }

    /**
     * Skips re-renders that would discard unsaved flavour text (as the core prose-mirror sheet does).
     */
    protected override _canRender(options: Parameters<Base['_canRender']>[0]) {
        if (
            (options as { resync?: boolean }).resync ||
            !this.rendered ||
            !this.options.window.frame
        )
            return true;
        if (options.window && 'detached' in options.window) return true;

        return !this._isEditorDirty();
    }

    /**
     * Re-renders the parent journal when the editor is autosaved (as the core prose-mirror sheet does).
     */
    protected _onAutosave(): void {
        this.page.parent?.render(false);
    }

    protected _isEditorDirty(): boolean {
        return Boolean(
            this.form
                ?.querySelector<HTMLElement & { isDirty(): boolean }>('prose-mirror')
                ?.isDirty(),
        );
    }

    protected override async _prepareContentContext(
        context: MapViewContext,
        options: Parameters<Base['_prepareContentContext']>[1],
    ): Promise<void> {
        await super._prepareContentContext(context, options);

        const page = this.page;
        const system = page.system as unknown as { divisions: number; mapImage: string };

        context.system = system;
        context.text = { content: page.text.content ?? '' };

        if (this.isView) {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- fvtt-types types `game.user` as a non-constructed User
            context.canRun = Boolean(game.user && canRun(page, game.user));
            context.lines = divisionLinesContext(system.divisions);
            context.text.enriched =
                await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                    context.text.content,
                    // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- fvtt-types: `page` is a JournalEntryPage, not recognised as AnyDocument
                    { relativeTo: page, secrets: page.isOwner },
                );
        } else {
            context.divisionChoices = Object.fromEntries(
                Array.from({ length: MAX_DIVISIONS }, (_, index) => [
                    String(index + 1),
                    `${MODULE_ID}.sheet.divisionOption${String(index + 1)}`,
                ]),
            );
        }
    }
}
