import * as urlLib from 'url';

export function getUtmParams(url: string) {
  const utm: Record<string, string> = {};
  if (!url) {
    return utm;
  }

  const params = new URLSearchParams(urlLib.parse(url).query || undefined);
  for (const [key, value] of params.entries()) {
    if (key.startsWith('utm_')) {
      utm[key.slice('utm_'.length)] = value; // Removes 'utm_' from the key 'utm_campaign' -> 'campaign'
    }
  }
  return utm;
}
