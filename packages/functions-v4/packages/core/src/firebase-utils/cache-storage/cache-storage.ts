import fetch from 'node-fetch';
import {storage} from '../../firebase';

const ASSETS_BUCKET_NAME = 'power-my-analytics-cache';
const assetsCacheBucket = (storage() as any).bucket(ASSETS_BUCKET_NAME);

export async function cacheImage(url: string, path: string) {
  const file = assetsCacheBucket.file(path);
  const res = await fetch(url);
  const buffer = await res.buffer();
  await file.save(buffer, {contentType: 'image/jpeg'});
  return `https://firebasestorage.googleapis.com/v0/b/power-my-analytics-cache/o/${path.replace(
    /\//g,
    '%2F'
  )}?alt=media`;
}
