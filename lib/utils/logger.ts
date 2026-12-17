type LogLevel = 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

class Logger {
  private log(level: LogLevel, message: string, context?: LogContext): void {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...(context && { context }),
    };

    // В продакшене можно заменить на внешний сервис (Sentry, LogRocket, etc.)
    if (process.env.NODE_ENV === 'production') {
      // Отправляем только errors в продакшене
      if (level === 'error') {
        console.error(JSON.stringify(logEntry));
      }
    } else {
      // В разработке логируем всё
      console[level](message, context || '');
    }
  }

  info(message: string, context?: LogContext): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log('warn', message, context);
  }

  error(message: string, context?: LogContext): void {
    this.log('error', message, context);
  }
}

export const logger = new Logger();
