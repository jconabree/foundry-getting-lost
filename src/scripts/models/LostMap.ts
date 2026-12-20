import { MAX_DIVISIONS } from '../constants.js';

declare global {
    interface DocumentClassConfig {
        LostMap: typeof LostMap;
    }
}

export class LostMap<Schema extends LostMapSchema = LostMapSchema> extends foundry.abstract
    .TypeDataModel<Schema, foundry.documents.BaseJournalEntry> {
    static override defineSchema(): LostMapSchema {
        return {
            name: new foundry.data.fields.StringField({ required: true }),
            mapImage: new foundry.data.fields.FilePathField({
                required: true,
                categories: ['IMAGE'],
            }),
            divisions: new foundry.data.fields.NumberField({
                initial: 3,
                min: 1,
                max: MAX_DIVISIONS,
                integer: true,
                nullable: false,
            }),
            rollTableAdjustments: new foundry.data.fields.JSONField({
                required: true,
                initial: JSON.stringify({
                    type: 'even',
                }),
            }),
        };
    }
}

export type LostMapSpreadEven = 'even';
export type LostMapSpreadCustom = 'custom';
interface LostMapQuadrantSpread {
    1: number;
    2: number;
    3: number;
    4: number;
}

export interface LostMapRollTableAdjustment {
    type: LostMapSpreadEven | LostMapSpreadCustom;
    adjustments?: null | LostMapQuadrantSpread[];
}

// Schema interface to aid with type inference (optional but useful)
export interface LostMapSchema extends foundry.data.fields.DataSchema {
    name: foundry.data.fields.StringField<{ required: boolean }>;
    mapImage: foundry.data.fields.FilePathField<{ required: boolean; categories: ['IMAGE'] }>;
    divisions: foundry.data.fields.NumberField<{
        initial: number;
        min: number;
        max: number;
        integer: true;
        nullable: false;
    }>;
    rollTableAdjustments: foundry.data.fields.JSONField<{ initial: string; required: boolean }>;
}
