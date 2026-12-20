import { LOST_MAP_RESULT, MAX_DIVISIONS, MODULE_ID } from '../constants.js';
import logger from '../logger.js';

const inFlight = new Set<string>();

/**
 * Localizes a module key; falls back to the key before i18n is ready.
 */
const t = (key: string, data?: Record<string, string>) => {
    const full = `${MODULE_ID}.${key}`;

    /* eslint-disable unicorn/no-optional-chaining-on-undeclared-variable -- `game` is a Foundry global; `?.` guards i18n not being ready */
    return data ? (game.i18n?.format(full, data) ?? full) : (game.i18n?.localize(full) ?? full);
    /* eslint-enable unicorn/no-optional-chaining-on-undeclared-variable -- end of guarded block */
};

function notify(level: 'warn' | 'error', key: string, data?: Record<string, string>) {
    // eslint-disable-next-line unicorn/no-optional-chaining-on-undeclared-variable -- `ui` is a Foundry global; `?.` guards notifications not being ready
    ui.notifications?.[level](t(key, data));
}

/**
 * Whether the user may run a Lost Map: they must be able to update the parent journal.
 * @param page The Lost Map page.
 * @param user The user attempting the run.
 * @returns True when the run is permitted.
 */
export function canRun(page: JournalEntryPage, user: User): boolean {
    return page.parent?.canUserModify(user, 'update') === true;
}

function isReady(mapImage: unknown, divisions: unknown): boolean {
    return (
        typeof mapImage === 'string' &&
        mapImage !== '' &&
        typeof divisions === 'number' &&
        Number.isSafeInteger(divisions) &&
        divisions >= 1 &&
        divisions <= MAX_DIVISIONS
    );
}

/**
 * One more than the highest existing page sort, always finite.
 */
function nextSort(journal: JournalEntry): number {
    let max = 0;

    for (const { sort } of journal.pages.contents) {
        if (typeof sort === 'number' && Number.isFinite(sort) && sort > max) {
            max = sort;
        }
    }

    return max + CONST.SORT_INTEGER_DENSITY;
}

async function createResultPage(
    page: JournalEntryPage,
    journal: JournalEntry,
    results: number[],
): Promise<JournalEntryPage | null> {
    const system = page.system as {
        mapImage: string;
        divisions: number;
        rollTableAdjustments: unknown;
    };
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- fvtt-types types `name` as string; keep the runtime fallback
    const name = t('result.pageName', { name: page.name ?? '' });
    const data = {
        type: `${MODULE_ID}.${LOST_MAP_RESULT}`,
        name,
        system: {
            name,
            mapImage: system.mapImage,
            divisions: system.divisions,
            rollTableAdjustments: system.rollTableAdjustments,
            rollResult: results,
        },
        sort: nextSort(journal),
        text: page.text,
    };

    try {
        const [created] = (await journal.createEmbeddedDocuments('JournalEntryPage', [
            data,
        ] as never)) as unknown as JournalEntryPage[];

        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- `created` is undefined if Foundry returns no documents
        return created ?? null;
    } catch (error) {
        logger.error('Could not create result page', error);

        return null;
    }
}

async function run(
    page: JournalEntryPage,
    journal: JournalEntry,
): Promise<JournalEntryPage | null> {
    const { divisions } = page.system as { divisions: number };
    const roll = await new Roll(`${String(divisions)}d20`).evaluate();
    const [dice] = roll.dice;
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- a roll without dice terms has no `dice[0]`
    const results = (dice?.results ?? []).map(({ result }) => result);

    const resultPage = await createResultPage(page, journal, results);

    if (!resultPage) {
        notify('error', 'notifications.createFailed');

        return null;
    }

    try {
        await roll.toMessage({
            speaker: ChatMessage.getSpeaker(),
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- fvtt-types types `name` as string; keep the runtime fallback
            flavor: t('result.chatFlavor', { name: foundry.utils.escapeHTML(page.name ?? '') }),
        });
    } catch (error) {
        logger.warn('Could not post the roll to chat', error);
        notify('warn', 'notifications.chatFailed');
    }

    try {
        await foundry.documents.collections.Journal.show(resultPage);
    } catch (error) {
        logger.error('Could not show the result page', error);
        notify('error', 'notifications.showFailed');
    }

    return resultPage;
}

/**
 * Rolls a Lost Map, creates its result page, posts the roll to chat and shows the page.
 * @param page The Lost Map page.
 * @returns The created result page, or null when nothing was created.
 */
export async function runLostMap(page: JournalEntryPage): Promise<JournalEntryPage | null> {
    try {
        return await runChecked(page);
    } catch (error) {
        logger.error('Lost map run failed', error);
        notify('error', 'notifications.createFailed');

        return null;
    }
}

async function runChecked(page: JournalEntryPage): Promise<JournalEntryPage | null> {
    const journal = page.parent;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- fvtt-types types `game.user` as a non-constructed User
    if (!journal || !game.user || !canRun(page, game.user)) {
        notify('warn', 'notifications.notAllowed');

        return null;
    }

    const { mapImage, divisions } = page.system as { mapImage: unknown; divisions: unknown };

    if (!isReady(mapImage, divisions)) {
        notify('warn', 'notifications.notReady', { max: String(MAX_DIVISIONS) });

        return null;
    }

    if (!page.id || inFlight.has(page.id)) {
        return null;
    }

    inFlight.add(page.id);

    try {
        return await run(page, journal);
    } finally {
        inFlight.delete(page.id);
    }
}
