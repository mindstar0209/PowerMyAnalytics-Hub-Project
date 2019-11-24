export function base64encode(str: string) {
  return Buffer.from(str).toString('base64');
}
