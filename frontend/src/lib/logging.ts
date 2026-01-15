const ENV = process.env.NODE_ENV;

export const logInfo = (...args: any[]) => ENV === 'development' && console.log(...args);

export const logWarn = (...args: any[]) => ENV === 'development' && console.warn(...args);

export const logError = (...args: any[]) => ENV === 'development' && console.error(...args);