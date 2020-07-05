export function inspectMemory(step: any) {
  console.log('Step', step);
  const used = process.memoryUsage();
  for (const [key, val] of Object.entries(used)) {
    console.log(`${key} ${Math.round(val / 1024 / 1024 * 100) / 100} MB`);
  }
}
