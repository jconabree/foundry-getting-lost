import { LOST_MAP, LOST_MAP_RESULT, MODULE_ID } from './constants.js';
import { LostMap } from './models/LostMap.js';
import { LostMapResult } from './models/LostMapResult.js';
import LostMapResultSheet from './sheets/LostMapResultSheet.js';
import LostMapSheet from './sheets/LostMapSheet.js';

/**
 * Registers the data models and page sheets. Call from the `init` hook.
 */
export function registerModule(): void {
    Object.assign(CONFIG.JournalEntryPage.dataModels, {
        [`${MODULE_ID}.${LOST_MAP}`]: LostMap,
        [`${MODULE_ID}.${LOST_MAP_RESULT}`]: LostMapResult,
    });

    const { DocumentSheetConfig } = foundry.applications.apps;
    const sheets = [
        [LOST_MAP, LostMapSheet],
        [LOST_MAP_RESULT, LostMapResultSheet],
    ] as const;

    for (const [subtype, sheet] of sheets) {
        DocumentSheetConfig.registerSheet(foundry.documents.JournalEntryPage, MODULE_ID, sheet, {
            types: [`${MODULE_ID}.${subtype}`],
            makeDefault: true,
            canConfigure: false,
            label: `${MODULE_ID}.sheet.${subtype}`,
        });
    }
}
