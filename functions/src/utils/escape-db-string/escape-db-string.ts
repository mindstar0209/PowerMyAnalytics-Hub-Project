export function escapeDBString(str: string) {
  return str.replace(/\//g, '-')
}
