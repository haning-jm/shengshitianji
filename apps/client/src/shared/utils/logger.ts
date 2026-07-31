const isDev = typeof import.meta !== 'undefined' && !!import.meta.env?.DEV;

export const logger = {
  log: (...args: unknown[]) => {
    if (isDev) console.log(...args);
  },
  warn: (...args: unknown[]) => {
    if (isDev) console.warn(...args);
  },
  error: (...args: unknown[]) => {
    console.error(...args);
    // TODO: 接入远程错误上报（Sentry/Bugsnag）
  },
};
