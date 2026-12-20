import { MODULE_ID, SETTING_SHOW_DIVISIONS } from './constants.js';

class Settings {
    /**
     * @public
     */
    init() {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- settings exist once `init` has fired, which is when this runs
        game.settings!.register(MODULE_ID, SETTING_SHOW_DIVISIONS, {
            name: `${MODULE_ID}.settings.${SETTING_SHOW_DIVISIONS}.name`,
            hint: `${MODULE_ID}.settings.${SETTING_SHOW_DIVISIONS}.hint`,
            scope: 'world',
            config: true,
            type: Boolean,
            default: true,
        });
    }

    getValue(key: typeof SETTING_SHOW_DIVISIONS) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- settings exist once `init` has fired
        return game.settings!.get(MODULE_ID, key);
    }

    setValue(key: typeof SETTING_SHOW_DIVISIONS, isEnabled: boolean) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- settings exist once `init` has fired
        return game.settings!.set(MODULE_ID, key, isEnabled);
    }
}

export default new Settings();
