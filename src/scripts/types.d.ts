import type { LostMap } from './models/LostMap.js';
import type { LostMapResult } from './models/LostMapResult.js';

declare module '@league-of-foundry-developers/fvtt-types/configuration' {
    interface DataModelConfig {
        JournalEntryPage: {
            'foundry-getting-lost.lostMap': typeof LostMap;
            'foundry-getting-lost.lostMapResult': typeof LostMapResult;
        };
    }

    interface SettingConfig {
        'foundry-getting-lost.results-show-divisions': boolean;
    }
}
