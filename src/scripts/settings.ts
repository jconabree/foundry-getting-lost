import { MODULE_ID, SETTING_SHOW_DIVISIONS } from './constants.js';

class Settings {
    /**
     * @public
     */
    init() {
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
        return game.settings!.get(MODULE_ID, key);
    }

    setValue(key: typeof SETTING_SHOW_DIVISIONS, value: boolean) {
        return game.settings!.set(MODULE_ID, key, value);
    }
}

export default new Settings();
