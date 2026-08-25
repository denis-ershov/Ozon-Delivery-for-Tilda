/**
 * Структурированный логгер ядра.
 * @see docs/LOGGING_TELEMETRY.md
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const LOG_LEVEL_WEIGHTS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

export interface LoggerOptions {
  prefix?: string;
  level?: LogLevel;
}

export class Logger {
  private prefix: string;
  private currentLevel: LogLevel;

  constructor(options: LoggerOptions = {}) {
    this.prefix = options.prefix || '[OzonDelivery]';
    this.currentLevel = options.level || 'info';
  }

  public setLevel(level: LogLevel): void {
    this.currentLevel = level;
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_WEIGHTS[level] >= LOG_LEVEL_WEIGHTS[this.currentLevel];
  }

  private formatMessage(msg: string): string {
    const time = new Date().toISOString().substring(11, 19);
    return `${this.prefix} [${time}] ${msg}`;
  }

  public debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.debug(this.formatMessage(message), ...args);
    }
  }

  public info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.info(this.formatMessage(message), ...args);
    }
  }

  public warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage(message), ...args);
    }
  }

  public error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(this.formatMessage(message), ...args);
    }
  }
}
