export async function inspectDeviceMemory() {
  // Utility function for inspecting memory usage, when functions spawn new processes (e.g. Puppeteer)
  const si = require('systeminformation');

  const data = await si.mem();
  const total = Math.round(data.total  / 1024 / 1024).toLocaleString();
  const used = Math.round((data.used)  / 1024 / 1024).toLocaleString();
  console.log(`[Memory] Using ${used}/${total}MB of system memory.`);
}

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
  return Math.round((val / 1024 / 1024) * 100) / 100 + 'MB';
}

export function logConsoleMemory() {
  for (const f of ['log', 'debug', 'info', 'warn', 'error']) {
    const log = (console as any)[f];
    (console as any)[f] = (...args: any[]) => {
      log(new Date().toString(), currentTotalMemory() + ':', ...args);
    };
  }
  console.log();
}

export function memoryLog(...args: any[]) {
  console.log('[Memory]', ...args, currentTotalMemory());
}
