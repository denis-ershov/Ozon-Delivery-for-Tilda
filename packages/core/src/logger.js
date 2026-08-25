/**
 * Структурированный логгер ядра.
 * @see docs/LOGGING_TELEMETRY.md
 */
const LOG_LEVEL_WEIGHTS = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40,
    silent: 100,
};
export class Logger {
    prefix;
    currentLevel;
    constructor(options = {}) {
        this.prefix = options.prefix || '[OzonDelivery]';
        this.currentLevel = options.level || 'info';
    }
    setLevel(level) {
        this.currentLevel = level;
    }
    shouldLog(level) {
        return LOG_LEVEL_WEIGHTS[level] >= LOG_LEVEL_WEIGHTS[this.currentLevel];
    }
    formatMessage(msg) {
        const time = new Date().toISOString().substring(11, 19);
        return `${this.prefix} [${time}] ${msg}`;
    }
    debug(message, ...args) {
        if (this.shouldLog('debug')) {
            console.debug(this.formatMessage(message), ...args);
        }
    }
    info(message, ...args) {
        if (this.shouldLog('info')) {
            console.info(this.formatMessage(message), ...args);
        }
    }
    warn(message, ...args) {
        if (this.shouldLog('warn')) {
            console.warn(this.formatMessage(message), ...args);
        }
    }
    error(message, ...args) {
        if (this.shouldLog('error')) {
            console.error(this.formatMessage(message), ...args);
        }
    }
}
//# sourceMappingURL=logger.js.map