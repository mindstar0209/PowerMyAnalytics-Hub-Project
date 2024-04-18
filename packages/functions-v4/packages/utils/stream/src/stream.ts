import fetch from 'node-fetch';

import {chain} from 'stream-chain';
import {createGunzip} from 'node:zlib';
import {streamArray} from 'stream-json/streamers/StreamArray';
import {parser} from 'stream-json';
export const replaceStream = require('replacestream');

export const chainStreams = chain;


export async function streamGzip(url: string, headers: any = {}) {
  headers['Content-Encoding'] = 'gzip';

  const response = await fetch(url, {headers});
  if (!response.ok) {
    throw new Error(`Failed to get response body. ${response.status} ${response.statusText} from ${url}`);
  }

  if (response.headers.get('content-encoding') !== 'gzip') {
    // Use createGunzip to decompress the response
    const gunzip = createGunzip();
    return response.body.pipe(gunzip);
  }

  return response.body;
}

// This function is slow, and should only be used for large files that don't fit in memory
export function streamJSONArray(strStream: NodeJS.ReadableStream) {
  return chain([
    strStream as any,
    parser(),
    streamArray(),
    ({value}) => value,
  ]);
}

export async function* streamAsyncGenerator(stream: NodeJS.ReadableStream) {
  for await (const item of stream) {
    yield item;
  }
}