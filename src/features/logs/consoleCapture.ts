import type { AddLog } from './logStore';

export function installConsoleCapture(addLog: AddLog) {
  const original = {
    log: console.log,
    warn: console.warn,
    error: console.error,
  };

  console.log = (...args: unknown[]) => {
    const message = 'Console log';
    original.log(message);
    addLog('console', 'info', message, { argumentCount: args.length });
  };

  console.warn = (...args: unknown[]) => {
    const message = 'Console warning';
    original.warn(message);
    addLog('console', 'warning', message, { argumentCount: args.length });
  };

  console.error = (...args: unknown[]) => {
    const message = 'Console error';
    original.error(message);
    addLog('console', 'error', message, { argumentCount: args.length });
  };

  return () => {
    console.log = original.log;
    console.warn = original.warn;
    console.error = original.error;
  };
}
