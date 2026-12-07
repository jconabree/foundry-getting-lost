declare global {
    interface SettingConfig {
        'foundry-getting-lost.results-show-divisions': boolean;
    }
}

const SETTINGS_ID = 'foundry-getting-lost';

class Settings {
    /**
     * @public
     */
    init() {
        game.settings!.register(SETTINGS_ID, 'results-show-divisions', {
            name: 'foundry-getting-lost.settings.results-show-divisions.name',
            hint: 'foundry-getting-lost.settings.results-show-divisions.hint',
            scope: 'world',
            config: true,
            type: Boolean,
            default: true,
        });
    }

    getValue(key: 'results-show-divisions') {
        return game.settings!.get(SETTINGS_ID, key);
    }

    setValue(key: 'results-show-divisions', value: boolean) {
        return game.settings!.set(SETTINGS_ID, key, value);
    }
}

export default new Settings();
