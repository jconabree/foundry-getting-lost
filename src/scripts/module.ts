import { guard } from './guard.js';
import { registerModule } from './registration.js';
import settings from './settings.js';

const onInit = guard(() => {
    settings.init();
    registerModule();
});

Hooks.once('init', () => {
    void onInit();
});
