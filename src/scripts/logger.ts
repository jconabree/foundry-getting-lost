/* eslint-disable no-console -- module logger: the sanctioned console sink (.claude/rules/code-quality.md) */
import { MODULE_ID } from './constants.js';

class Logger {
    #prefix = MODULE_ID;

    prefix(message: string) {
        return `${this.#prefix} - ${message}`;
    }

    log(...data: unknown[]) {
        const [message, ...rest] = data;

        if (typeof message === 'string') {
            console.log(this.prefix(message), ...rest);
            return;
        }

        console.log(...data);
    }

    error(...data: unknown[]) {
        const [message, ...rest] = data;

        if (typeof message === 'string') {
            console.error(this.prefix(message), ...rest);
            return;
        }

        console.error(...data);
    }

    warn(...data: unknown[]) {
        const [message, ...rest] = data;

        if (typeof message === 'string') {
            console.warn(this.prefix(message), ...rest);
            return;
        }

        console.warn(...data);
    }
}

export default new Logger();
