/**
 * Структурированный логгер ядра.
 * @see docs/LOGGING_TELEMETRY.md
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';
export interface LoggerOptions {
    prefix?: string;
    level?: LogLevel;
}
export declare class Logger {
    private prefix;
    private currentLevel;
    constructor(options?: LoggerOptions);
    setLevel(level: LogLevel): void;
    private shouldLog;
    private formatMessage;
    debug(message: string, ...args: any[]): void;
    info(message: string, ...args: any[]): void;
    warn(message: string, ...args: any[]): void;
    error(message: string, ...args: any[]): void;
}
//# sourceMappingURL=logger.d.ts.map