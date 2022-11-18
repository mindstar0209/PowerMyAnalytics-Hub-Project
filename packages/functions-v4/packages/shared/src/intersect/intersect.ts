export function intersect(a: any[] | null, b: any[] | null): any[] {
  if (!a) {
    return b || [];
  }
  if (!b) {
    return a || [];
  }
  const bSet = new Set(b);
  return [...a].filter(i => bSet.has(i));
}
