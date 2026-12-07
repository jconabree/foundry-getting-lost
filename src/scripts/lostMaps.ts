import { LostMap } from './models/LostMap.js';
import { LostMapResult } from './models/LostMapResult.js';
import LostMapSheet from './sheets/LostMap.js';
import LostMapResultSheet from './sheets/LostMapResult.js';

const MODULE_ID = 'foundry-getting-lost';

class LostMapsHelper {
    init() {
        this.initModel();
    }

    initModel() {
        Object.assign(CONFIG.JournalEntryPage.dataModels, {
            [`${MODULE_ID}.lostMap`]: LostMap,
            [`${MODULE_ID}.lostMapResult`]: LostMapResult,
        });

        foundry.applications.apps.DocumentSheetConfig.registerSheet(
            foundry.documents.JournalEntryPage,
            MODULE_ID,
            LostMapSheet,
            {
                label: `${MODULE_ID}.sheet.lostMap`,
                types: [`${MODULE_ID}.lostMap`],
                canConfigure: false,
                makeDefault: true,
            },
        );

        foundry.applications.apps.DocumentSheetConfig.registerSheet(
            foundry.documents.JournalEntryPage,
            MODULE_ID,
            LostMapResultSheet,
            {
                label: `${MODULE_ID}.sheet.lostMapResult`,
                types: [`${MODULE_ID}.lostMapResult`],
                makeDefault: true,
                canConfigure: false,
            },
        );
    }
}

export default new LostMapsHelper();
