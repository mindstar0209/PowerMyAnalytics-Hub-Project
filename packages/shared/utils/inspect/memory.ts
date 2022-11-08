export function inspectMemory(step: any) {
  console.log('Step', step);
  const used = process.memoryUsage();
  for (const [key, val] of Object.entries(used)) {
    console.log(`${key} ${Math.round((val / 1024 / 1024) * 100) / 100} MB`);
  }
}

export function currentTotalMemory() {
  if ('gc' in global) {
    (global as any).gc();
  }
  const usage = process.memoryUsage();
  const val = usage.heapTotal;
  return Math.round((val / 1024 / 1024) * 100) / 100 + ' MB';
}

export function logConsoleMemory() {
  for (const f of ['log', 'info', 'warn', 'error']) {
    const log = (console as any)[f];
    (console as any)[f] = (...args: any[]) => {
      log(new Date(), currentTotalMemory(), '\n', ...args);
    };
  }
  console.log();
}
``;
