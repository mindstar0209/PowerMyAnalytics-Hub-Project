export function escapeDBString(str: string | number) {
  return String(str).replace(/\//g, '-');
}
