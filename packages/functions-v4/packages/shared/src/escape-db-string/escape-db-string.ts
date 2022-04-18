export function escapeDBString(str: string | number) {
  // Replace slashes with dashes and periods with the Unicode dot character (for proper updates in Firestore)
  return String(str).replace(/\//g, '-').replace(/\./g, '\u2024');
}
